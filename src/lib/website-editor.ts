// The Edit website tab, in the owner's browser. The frame shows the real page
// (same site, so this script can reach into it). Changes are kept here until
// Save, even when switching pages, then posted to /hub/website/save/ in one go.
import { tidy, toHtml, toPlain, type Vars } from "./copy-format";

type Picture = { src: string; alt: string };
type PictureDraft = Picture & { file?: Blob; original?: boolean };
type Data = {
  vars: Vars;
  text: Record<string, { label: string; max: number; original: string; live: string }>;
  photos: Record<string, { label: string; width: number; height: number; original: Picture; live: Picture }>;
};
type Step = { kind: "text"; key: string; was: string | undefined } | { kind: "photo"; key: string; was: PictureDraft | undefined };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const frameCss = `
  html, body { overflow-x: clip; touch-action: pan-x pan-y; }
  a, button, summary { cursor: default; }
  [data-host-form] { pointer-events: none; opacity: .6; }
  [data-edit], [data-photo] { cursor: pointer; border-radius: 3px; outline: 2px dashed transparent; outline-offset: 3px; }
  [data-edit]:hover, [data-photo]:hover, [data-edit]:focus, [data-photo]:focus { outline-color: var(--color-orange); }
  [data-edit].is-changed, [data-photo].is-changed { outline: 2px solid var(--color-lime); }
  [data-edit][contenteditable] { cursor: text; outline: 3px solid var(--color-orange); min-width: 1ch; }
  [data-edit].is-long { outline-color: var(--color-danger); }
  [data-var] { cursor: default; }
  [contenteditable] [data-var] { background: rgb(127 211 245 / .35); border-radius: 3px; }
`;

/** Turns what was typed back into the saved form (see copy-format.ts). */
function readTyped(node: Node): string {
  return [...node.childNodes]
    .map((n) => {
      if (n.nodeType === Node.TEXT_NODE) return (n.textContent ?? "").replace(/\{\{|\}\}|\[\[|\]\]/g, "");
      const el = n as HTMLElement;
      if (el.dataset?.var) return `{{${el.dataset.var}}}`;
      if (el.nodeName === "BR") return " ";
      const inner = readTyped(el);
      return el.classList?.contains("mark") && inner.trim() ? `[[${inner}]]` : inner;
    })
    .join("");
}

export function startEditor() {
  const data = JSON.parse($("editor").dataset.editor ?? "") as Data;
  const frame = $<HTMLIFrameElement>("frame");
  const pageSelect = $<HTMLSelectElement>("page");
  const undoButton = $<HTMLButtonElement>("undo");
  const saveButton = $<HTMLButtonElement>("save");
  const originalButton = $<HTMLButtonElement>("original");
  const status = $("status");
  const count = $("count");

  const text = new Map<string, string>();
  const photos = new Map<string, PictureDraft>();
  const steps: Step[] = [];
  let doc: Document | undefined;
  let editing: { key: string; el: HTMLElement; cancelled: boolean } | undefined;
  let selected = "";
  let saving = false;

  const wording = (key: string) => text.get(key) ?? data.text[key].live;
  const picture = (key: string): PictureDraft => photos.get(key) ?? data.photos[key].live;
  const tooLong = (key: string, raw = wording(key)) => toPlain(raw, data.vars).trim().length - data.text[key].max;
  const all = (selector: string) => [...(doc?.querySelectorAll<HTMLElement>(selector) ?? [])];
  const say = (message: string, bad = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", bad);
  };

  function paint(key: string) {
    for (const el of all(`[data-edit="${key}"]`)) {
      if (el === editing?.el) continue;
      el.innerHTML = toHtml(wording(key), data.vars, true);
      el.classList.toggle("is-changed", text.has(key));
      el.classList.toggle("is-long", tooLong(key) > 0);
    }
  }
  function paintPhoto(key: string) {
    for (const el of all(`[data-photo="${key}"]`) as HTMLImageElement[]) {
      const p = picture(key);
      if (el.getAttribute("src") !== p.src) el.src = p.src;
      el.alt = p.alt;
      el.classList.toggle("is-changed", photos.has(key));
    }
  }

  function refresh(message?: string) {
    const n = text.size + photos.size;
    undoButton.disabled = saving || steps.length === 0;
    saveButton.disabled = saving || n === 0;
    if (message !== undefined) say(message);
    else say(n === 0 ? "No changes yet." : `${n} ${n === 1 ? "change" : "changes"} not saved yet.`);
    showCount();
  }
  function showCount() {
    const entry = data.text[selected];
    originalButton.hidden = !entry || (!editing && wording(selected) === entry.original);
    if (!entry) return void (count.textContent = "");
    const raw = editing ? tidy(readTyped(editing.el), data.vars) : wording(selected);
    const over = tooLong(selected, raw);
    count.textContent = over > 0 ? `${entry.label}: ${over} ${over === 1 ? "letter" : "letters"} too long` : `${entry.label}: ${entry.max + over} of ${entry.max} letters`;
    count.classList.toggle("text-danger", over > 0);
    count.classList.toggle("text-muted", over <= 0);
    editing?.el.classList.toggle("is-long", over > 0);
  }

  function setText(key: string, value: string) {
    if (value === wording(key)) return;
    steps.push({ kind: "text", key, was: text.get(key) });
    if (value === data.text[key].live) text.delete(key);
    else text.set(key, value);
  }

  function edit(el: HTMLElement) {
    if (editing?.el === el || saving) return;
    finish();
    const key = el.dataset.edit as string;
    editing = { key, el, cancelled: false };
    selected = key;
    try {
      el.contentEditable = "plaintext-only";
    } catch {
      el.contentEditable = "true"; // Older Firefox. Pasting is made plain below.
    }
    el.focus();
    refresh("Type your change, then click anywhere else.");
  }

  function finish() {
    if (!editing) return;
    const { key, el, cancelled } = editing;
    const typed = tidy(readTyped(el), data.vars);
    editing = undefined;
    el.removeAttribute("contenteditable");
    let note: string | undefined;
    if (!cancelled) {
      if (toPlain(typed, data.vars).trim()) setText(key, typed);
      else note = `${data.text[key].label} can't be blank, so it was put back.`;
    }
    paint(key);
    refresh(note);
  }

  // --- The page in the frame ---
  frame.addEventListener("load", () => {
    doc = frame.contentDocument ?? undefined;
    if (!doc || !doc.querySelector("[data-edit]")) {
      doc = undefined;
      if (frame.src) say("That page didn't load. You may be signed out. Sign in again in another tab, then pick the page again.", true);
      return;
    }
    const style = doc.createElement("style");
    style.textContent = frameCss;
    doc.head.append(style);
    for (const el of all("[data-edit], [data-photo]")) el.tabIndex = 0;
    for (const key of text.keys()) paint(key);
    for (const key of photos.keys()) paintPhoto(key);

    const target = (e: Event) => (e.target as Element).closest?.<HTMLElement>("[data-edit], [data-photo]");
    const open = (el: HTMLElement) => (el.dataset.edit ? edit(el) : openPhoto(el.dataset.photo as string));
    const explain = (e: Event) => {
      const t = e.target as Element;
      const setting = t.closest?.<HTMLElement>("[data-from-settings]")?.dataset.fromSettings;
      if (setting) say(`${setting} can be changed in the Settings tab.`);
      else if (t.closest?.("a[href^='tel:'], a[href^='mailto:']")) say("Your phone and email can be changed in the Settings tab.");
      else if (t.closest?.("a, img, svg, form, summary, button")) say("That part is locked. Ask Blake if it needs to change.");
    };
    let touch = false;
    doc.addEventListener("pointerdown", (e) => (touch = e.pointerType !== "mouse"), true);
    // Links, buttons and the request form do nothing here.
    doc.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const el = target(e);
      if (editing && !editing.el.contains(e.target as Node)) finish();
      if (!touch) return;
      if (el) open(el);
      else explain(e);
    }, true);
    doc.addEventListener("dblclick", (e) => {
      const el = target(e);
      if (el) open(el);
      else explain(e);
    }, true);
    doc.addEventListener("submit", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    doc.addEventListener("dragstart", (e) => e.preventDefault(), true);
    doc.addEventListener("drop", (e) => e.preventDefault(), true);
    doc.addEventListener("paste", (e) => {
      if (!editing) return;
      e.preventDefault();
      doc?.execCommand("insertText", false, (e.clipboardData?.getData("text/plain") ?? "").replace(/\s+/g, " "));
    }, true);
    doc.addEventListener("input", () => editing && showCount(), true);
    doc.addEventListener("keydown", (e) => {
      const el = target(e);
      if (editing) {
        if (e.isComposing) return;
        if (e.key === "Enter") {
          e.preventDefault();
          const done = editing.el;
          finish();
          done.focus();
        } else if (e.key === "Escape") {
          e.preventDefault();
          editing.cancelled = true;
          finish();
        } else if (e.key === " " && editing.el.closest("summary")) {
          // Space would fold the question instead of typing a space.
          e.preventDefault();
          doc?.execCommand("insertText", false, " ");
        }
      } else if (el && e.key === "Enter") {
        e.preventDefault();
        open(el);
      }
    }, true);
    doc.addEventListener("focusout", (e) => editing && e.target === editing.el && finish(), true);
    selected = "";
    refresh();
  });

  const loadPage = () => {
    finish();
    say("Loading the page...");
    frame.src = `/hub/website/page/${pageSelect.value}/`;
  };
  pageSelect.addEventListener("change", loadPage);
  $("phone-view").addEventListener("click", (e) => {
    const button = e.currentTarget as HTMLButtonElement;
    const on = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(on));
    frame.style.maxWidth = on ? "390px" : "";
  });

  // --- Undo and originals ---
  undoButton.addEventListener("click", () => {
    finish();
    const step = steps.pop();
    if (step?.kind === "text") {
      if (step.was === undefined) text.delete(step.key);
      else text.set(step.key, step.was);
      paint(step.key);
    } else if (step?.kind === "photo") {
      if (step.was === undefined) photos.delete(step.key);
      else photos.set(step.key, step.was);
      paintPhoto(step.key);
    }
    refresh();
  });
  originalButton.addEventListener("click", () => {
    if (editing) {
      editing.cancelled = true;
      finish();
    }
    if (!data.text[selected]) return;
    setText(selected, data.text[selected].original);
    paint(selected);
    refresh();
  });

  // --- Pictures ---
  const dialog = $<HTMLDialogElement>("photo");
  const canvas = $<HTMLCanvasElement>("photo-canvas");
  const zoom = $<HTMLInputElement>("photo-zoom");
  const file = $<HTMLInputElement>("photo-file");
  const alt = $<HTMLInputElement>("photo-alt");
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  let photoKey = "";
  let image: ImageBitmap | HTMLImageElement | undefined;
  let picked = false;
  let offset = { x: 0, y: 0 };

  const problem = (id: string, message: string) => {
    $(`${id}-error`).textContent = message;
    $(`${id}-error`).hidden = !message;
    $(id).setAttribute("aria-invalid", message ? "true" : "false");
  };
  const scale = () => (image ? Math.max(canvas.width / image.width, canvas.height / image.height) * Number(zoom.value) : 1);

  function draw() {
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--color-paper");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!image) return;
    const [w, h] = [image.width * scale(), image.height * scale()];
    // Never leave an empty edge.
    const [mx, my] = [(w - canvas.width) / 2, (h - canvas.height) / 2];
    offset = { x: Math.min(mx, Math.max(-mx, offset.x)), y: Math.min(my, Math.max(-my, offset.y)) };
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (canvas.width - w) / 2 + offset.x, (canvas.height - h) / 2 + offset.y, w, h);
  }

  function openPhoto(key: string) {
    if (saving) return;
    finish();
    photoKey = key;
    selected = "";
    picked = false;
    image = undefined;
    offset = { x: 0, y: 0 };
    zoom.value = "1";
    file.value = "";
    problem("photo-file", "");
    problem("photo-alt", "");
    const entry = data.photos[key];
    $("photo-title").textContent = entry.label;
    $("photo-zoom-wrap").hidden = true;
    canvas.width = entry.width;
    canvas.height = entry.height;
    canvas.style.touchAction = "auto";
    alt.value = picture(key).alt;
    draw();
    const now = new Image();
    now.onload = () => {
      if (picked || photoKey !== key) return;
      image = now;
      draw();
    };
    now.src = picture(key).src;
    dialog.showModal();
    refresh();
  }

  file.addEventListener("change", async () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    try {
      image = await createImageBitmap(chosen);
    } catch {
      problem("photo-file", "This file can't be opened as a picture. Use a JPG or PNG.");
      return;
    }
    picked = true;
    offset = { x: 0, y: 0 };
    zoom.value = "1";
    $("photo-zoom-wrap").hidden = false;
    canvas.style.touchAction = "none";
    const small = scale() > 1.5;
    problem("photo-file", small ? "This picture is small, so it may look blurry. A bigger one would be better." : "");
    draw();
  });
  zoom.addEventListener("input", draw);
  alt.addEventListener("input", () => alt.value.trim() && problem("photo-alt", ""));
  canvas.addEventListener("pointerdown", (e) => picked && canvas.setPointerCapture(e.pointerId));
  canvas.addEventListener("pointermove", (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    const ratio = canvas.width / canvas.clientWidth;
    offset.x += e.movementX * ratio;
    offset.y += e.movementY * ratio;
    draw();
  });
  canvas.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (!move || !picked) return;
    e.preventDefault();
    offset.x += move[0];
    offset.y += move[1];
    draw();
  });

  const setPhoto = (draft: PictureDraft) => {
    steps.push({ kind: "photo", key: photoKey, was: photos.get(photoKey) });
    const live = data.photos[photoKey].live;
    if (!draft.file && draft.src === live.src && draft.alt === live.alt) photos.delete(photoKey);
    else photos.set(photoKey, draft);
    paintPhoto(photoKey);
    dialog.close();
    refresh();
  };
  dialog.querySelector("form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const words = alt.value.replace(/\s+/g, " ").trim();
    problem("photo-alt", words ? "" : "Say what's in the picture in a few words.");
    if (!words) return alt.focus();
    if (!picked) {
      const now = picture(photoKey);
      if (words === now.alt) return dialog.close();
      return setPhoto({ ...now, alt: words, original: false });
    }
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob) return problem("photo-file", "This picture didn't work. Try another one.");
    setPhoto({ src: URL.createObjectURL(blob), alt: words, file: blob });
  });
  $("photo-cancel").addEventListener("click", () => dialog.close());
  $("photo-original").addEventListener("click", () => setPhoto({ ...data.photos[photoKey].original, original: true }));

  // --- Save ---
  /** Brings the Earlier versions list up to date without leaving the page. */
  async function refreshVersions() {
    try {
      const html = await (await fetch("/hub/website/")).text();
      const list = new DOMParser().parseFromString(html, "text/html").getElementById("versions");
      if (list) $("versions").replaceWith(list);
    } catch (err) {
      console.error("Edit website: versions list not refreshed", err);
    }
  }
  saveButton.addEventListener("click", async () => {
    finish();
    const long = [...text.keys()].find((k) => tooLong(k) > 0);
    if (long) {
      selected = long;
      refresh();
      return say(`Nothing was saved yet. "${data.text[long].label}" is too long.`, true);
    }
    const body = new FormData();
    body.set(
      "changes",
      JSON.stringify({
        text: Object.fromEntries([...text].map(([k, v]) => [k, v === data.text[k].original ? null : v])),
        photos: Object.fromEntries([...photos].map(([k, p]) => [k, p.original ? null : { alt: p.alt, file: Boolean(p.file) }])),
      }),
    );
    for (const [k, p] of photos) if (p.file) body.set(`photo:${k}`, p.file, `${k}.jpg`);

    saving = true;
    refresh("Saving...");
    let failed = "That didn't save. Check your internet and press Save again. Your changes are still here.";
    try {
      const res = await fetch("/hub/website/save/", { method: "POST", body, headers: { Accept: "application/json" } });
      if (res.redirected) failed = "You've been signed out. Sign in again in another tab, then press Save. Your changes are still here.";
      else {
        const reply = (await res.json()) as { ok: boolean; errors?: Record<string, string> };
        if (reply.ok) failed = "";
        else failed = `Nothing was saved yet. ${Object.values(reply.errors ?? {}).join(" ") || "Try again in a minute."}`;
      }
    } catch (err) {
      console.error("Edit website: save failed", err);
    }
    saving = false;
    if (failed) {
      refresh();
      return say(failed, true);
    }
    for (const [k, v] of text) data.text[k].live = v;
    for (const [k, p] of photos) data.photos[k].live = { src: p.src, alt: p.alt };
    const changed = [...text.keys()];
    const changedPhotos = [...photos.keys()];
    text.clear();
    photos.clear();
    steps.length = 0;
    changed.forEach(paint);
    changedPhotos.forEach(paintPhoto);
    refresh("Saved. The website shows it within a minute or two.");
    refreshVersions();
  });

  addEventListener("beforeunload", (e) => {
    if (text.size + photos.size) e.preventDefault();
  });

  loadPage();
}
