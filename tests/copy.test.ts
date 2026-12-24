import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { copyEntries, photoEntries, vars } from "../src/copy";
import { copyHistory, editEmail, htmlText, KEEP_VERSIONS, loadCopy, MAX_PHOTO_BYTES, photo, plainText, readPhoto, restoreCopy, saveCopy, sendEditEmail } from "../src/lib/copy";
import { tidy, toHtml, toPlain } from "../src/lib/copy-format";
import { memoryStore, type Store } from "../src/lib/store";
import { cornerstones, family, faqs, hostSteps, steps } from "../src/site";

const jpeg = (size = 10) => {
  const b = new Uint8Array(size);
  b.set([0xff, 0xd8, 0xff]);
  return b;
};
const save = (store: Store, text: Record<string, string | null>, by = "nancy") => saveCopy({ text }, {}, by, store);

// The live copy is kept between page views, so put the originals back.
afterEach(() => loadCopy({ store: memoryStore() }));

describe("wording format", () => {
  const facts = { phone: "704-555-0123", phoneLink: "704-555-0123" };
  it("fills in facts and underlines, and escapes everything else", () => {
    expect(toPlain("Call {{phone}} for [[more]]", facts)).toBe("Call 704-555-0123 for more");
    expect(toHtml("<b>Hi</b> & [[more]] {{phone}}", facts)).toBe('&lt;b&gt;Hi&lt;/b&gt; &amp; <span class="mark">more</span> 704-555-0123');
    expect(toHtml("{{phoneLink}}", facts)).toContain('href="tel:704-555-0123"');
    expect(toHtml("{{phone}}", facts, true)).toContain('contenteditable="false"');
  });
  it("tidies spaces, unknown facts and empty underlines", () => {
    expect(tidy("  Two\u00a0\n words {{secret}} [[ ]] {{phone}} ", facts)).toBe("Two words {{phone}}");
  });
});

describe("the wording file", () => {
  it("has originals that pass their own limits", () => {
    for (const [key, e] of Object.entries(copyEntries)) {
      expect(tidy(e.text, vars()), key).toBe(e.text);
      expect(toPlain(e.text, vars()).length, key).toBeLessThanOrEqual(e.max);
    }
  });
  it("gives every list item its own id, so edits stay with the right one", () => {
    for (const list of [cornerstones, faqs, steps, hostSteps, family.attention]) expect(new Set(list.map((i) => i.id)).size).toBe(list.length);
  });
  it("matches the pages: every key used exists, and every key is used", () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]));
    const source = files("src").filter((f) => f.endsWith(".astro")).map((f) => readFileSync(f, "utf8")).join("\n");
    const keys = Object.keys(copyEntries);
    const fixed = [...source.matchAll(/<T k="([^"]+)"/g)].map((m) => m[1]);
    expect(fixed.filter((k) => !copyEntries[k])).toEqual([]);
    const patterns = [...source.matchAll(/<T k=\{`([^`]+)`\}/g)].map((m) => new RegExp(`^${m[1].replace(/\$\{[^}]+\}/g, "[\\w-]+")}$`));
    expect(keys.filter((k) => !source.includes(`"${k}"`) && !patterns.some((p) => p.test(k)))).toEqual([]);
  });
});

describe("saving from Edit website", () => {
  it("puts new wording live, and null puts the original back", async () => {
    const store = memoryStore();
    expect((await save(store, { "home.title": "Snacks with [[more choices]]." })).ok).toBe(true);
    expect(plainText("home.title")).toBe("Snacks with more choices.");
    expect(htmlText("home.title")).toContain('<span class="mark">more choices</span>');
    await save(store, { "home.title": null });
    expect(plainText("home.title")).toBe("A vending machine with more options.");
  });

  it("saves nothing when any part is blank, too long or unknown", async () => {
    const store = memoryStore();
    const r = await save(store, { "home.title": "  ", cta: "x".repeat(31), "site.url": "https://example.com", constructor: "x", "faq.label": "Fine" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["constructor", "cta", "home.title", "site.url"]);
    expect(await store.read("copy")).toEqual([]);
  });

  it("keeps both owners' edits to different parts", async () => {
    const store = memoryStore();
    await save(store, { "faq.label": "Ask away" }, "stephen");
    await save(store, { "home.how.label": "Easy" }, "nancy");
    expect([plainText("faq.label"), plainText("home.how.label")]).toEqual(["Ask away", "Easy"]);
  });

  it("doesn't make a version when nothing changed", async () => {
    const store = memoryStore();
    await save(store, { "faq.label": "Good questions" });
    expect(await store.read("copy")).toEqual([]);
  });

  it("keeps the last versions and can go back to one or to the originals", async () => {
    const store = memoryStore();
    for (let i = 1; i <= KEEP_VERSIONS + 3; i++) await save(store, { "faq.label": `Version ${i}` });
    const history = await copyHistory(store);
    expect(history).toHaveLength(KEEP_VERSIONS);
    expect(history[0].text["faq.label"]).toBe(`Version ${KEEP_VERSIONS + 2}`);
    await restoreCopy(history[3].id, "stephen", store);
    expect(plainText("faq.label")).toBe(`Version ${KEEP_VERSIONS - 1}`);
    await restoreCopy("original", "stephen", store);
    expect(plainText("faq.label")).toBe("Good questions");
    expect((await copyHistory(store))[0].text["faq.label"]).toBe(`Version ${KEEP_VERSIONS - 1}`);
    expect((await restoreCopy("nope", "stephen", store)).ok).toBe(false);
  });
});

describe("pictures", () => {
  it("saves a picture, serves it, and clears it once no version needs it", async () => {
    const store = memoryStore();
    const change = { photos: { owners: { alt: "Us at the shop", file: true } } };
    expect((await saveCopy(change, { owners: jpeg() }, "nancy", store)).ok).toBe(true);
    const { src, alt } = photo("owners");
    expect(alt).toBe("Us at the shop");
    const id = src.match(/^\/photos\/(.+)\.jpg$/)?.[1] ?? "";
    expect(await readPhoto(id, store)).toEqual(jpeg());
    await saveCopy({ photos: { owners: null } }, {}, "nancy", store);
    expect(photo("owners").src).toBe(photoEntries.owners.src);
    expect(await readPhoto(id, store)).not.toBeNull(); // still in an earlier version
    for (let i = 0; i <= KEEP_VERSIONS; i++) await save(store, { "faq.label": `Version ${i}` });
    expect(await readPhoto(id, store)).toBeNull();
  });

  it("turns away files that aren't pictures, big ones, missing ones and blank descriptions", async () => {
    const store = memoryStore();
    const attempt = (file: Uint8Array | undefined, alt = "Us") => saveCopy({ photos: { owners: { alt, file: true } } }, file ? { owners: file } : {}, "nancy", store);
    expect((await attempt(new TextEncoder().encode("<svg onload=x>"))).ok).toBe(false);
    expect((await attempt(jpeg(MAX_PHOTO_BYTES + 1))).ok).toBe(false);
    expect((await attempt(undefined)).ok).toBe(false);
    expect((await attempt(jpeg(), " ")).ok).toBe(false);
    expect(await store.read("copy")).toEqual([]);
    expect(await readPhoto("../logins", store)).toBeNull();
  });
});

describe("the email to Blake", () => {
  it("shows before and after for each change", async () => {
    const r = await save(memoryStore(), { "home.title": "Cold drinks, fast." });
    if (!r.ok) throw new Error("save failed");
    const mail = editEmail("nancy", r.before, r.after, "https://example.com");
    expect(mail.subject).toBe("Nancy changed 1 thing on the Oogum website");
    expect(mail.text).toContain("Home: main headline\nBefore: A vending machine with more options.\nAfter: Cold drinks, fast.");
  });
  it("reports a refused email, so it lands in the logs", async () => {
    const r = await save(memoryStore(), { "faq.label": "Ask away" });
    if (!r.ok) throw new Error("save failed");
    process.env.RESEND_API_KEY = "test";
    const refuse = async () => new Response("no", { status: 403 });
    await expect(sendEditEmail("nancy", r.before, r.after, "https://example.com", refuse as typeof fetch)).rejects.toThrow("403");
    delete process.env.RESEND_API_KEY;
  });
});
