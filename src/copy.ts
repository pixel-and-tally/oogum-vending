/*
 * THE WORDING FILE. Every piece of text and every picture the owners can change
 * themselves in the hub (Edit website). The values here are the originals; what
 * they save wins until they press "Put back the original" (src/lib/copy.ts).
 *
 * Pages show text with <T k="home.title" /> and pictures with photo("owners").
 * {{phone}}, {{owners}}... are facts kept in Settings or site.ts, and
 * [[words]] get the lime underline (src/lib/copy-format.ts).
 *
 * Saved edits are stored by key, so never rename or reuse a key. Rules for the
 * wording are the same as site.ts: no em dashes, nothing invented.
 */
import type { Vars } from "./lib/copy-format";
import { cornerstones, family, faqs, hostSteps, locations, site, steps } from "./site";

export type CopyEntry = {
  /** What the owners see it called in the hub and in the save email. */
  label: string;
  text: string;
  /** Longest it can be, in letters as shown, so the layout holds. */
  max: number;
};

export type PhotoEntry = { label: string; src: string; alt: string; /** Size new pictures are cropped to. */ width: number; height: number };

/** Facts that wording can point at. Read fresh each time, since Settings can change them. */
export const vars = (): Vars => ({
  name: site.name,
  owners: site.owners,
  hometown: site.hometown,
  county: site.county,
  serviceArea: site.serviceArea,
  towns: site.towns.join(", "),
  phone: site.phone,
  phoneLink: site.phone,
  locations: locations.map((l) => `${l.name}, ${l.city}`).join("; "),
});

const copy: Record<string, CopyEntry> = {};
const plainLength = (text: string) => text.replace(/\[\[|\]\]/g, "").replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars()[k] ?? "").length;

/** Room to grow: headings a little, paragraphs more. Pass `max` where space is tight. */
const line = (key: string, label: string, text: string, max = Math.max(24, Math.ceil(plainLength(text) * 1.35))) => (copy[key] = { label, text, max });
const para = (key: string, label: string, text: string) => line(key, label, text, Math.max(80, Math.ceil(plainLength(text) * 1.6)));

// On every page
line("cta", "Main button (every page)", site.cta, 30);
line("call", "Call button (every page)", "Call {{phone}}", 26);
line("nav.home", "Menu: Home", "Home", 10);
line("nav.about", "Menu: About Us", "About Us", 12);
line("footer.owned", "Bottom of the page: owners", "Owned by {{owners}}. {{hometown}}.", 80);
line("footer.about", "Bottom of the page: about link", "About us", 24);

// Home
line("home.label", "Home: small line above the headline", "Family owned in {{hometown}}");
line("home.title", "Home: main headline", "A vending machine with [[more options]].", 55);
para("home.intro", "Home: opening paragraph", "Upgrade your store with a refrigerated smart AI machine full of cold drinks, snacks and healthier picks. Your customers tap, grab and go. We stock it, fix it and keep it full, and it costs you nothing. Honestly, the hardest part is picking where it goes.");
line("home.strip.lead", "Home: navy strip, green part", "Your neighbors in {{county}}.");
line("home.strip.text", "Home: navy strip, white part", "Proudly serving {{towns}} and the towns in between.");
line("home.pillars.label", "Home: small line above the pillars", "Our pillars");
line("home.pillars.title", "Home: pillars headline", "Five pillars. Every machine. No exceptions.");
para("home.pillars.intro", "Home: pillars paragraph", "This is what you get when an Oogum machine moves in. We're a little stubborn about all five.");
cornerstones.forEach((c, i) => {
  line(`pillar.${c.id}.title`, `Home: pillar ${i + 1} title`, c.title);
  para(`pillar.${c.id}.body`, `Home: pillar ${i + 1} text`, c.body);
});
line("home.family.label", "Home: small line above the family section", "About us");
line("home.family.title", "Home: family headline", family.promise);
para("home.family.p1", "Home: family, first paragraph", "{{name}} is owned and run by {{owners}} in {{hometown}}. We place the machines, keep them stocked and answer the phone ourselves.");
para("home.family.p2", "Home: family, second paragraph", "You're not an account number to us. You get a menu picked for your spot, a machine that tells us when it's running low, and a family that shows up when you call.");
line("home.family.button", "Home: family button", "Meet the family");
line("home.how.label", "Home: small line above how it works", "How it works");
line("home.how.title", "Home: how it works headline", "Tap, grab and go. That's the whole manual.");
steps.forEach((s, i) => {
  line(`step.${s.id}.title`, `Home: step ${i + 1} title`, s.title);
  para(`step.${s.id}.body`, `Home: step ${i + 1} text`, s.body);
});
line("home.close.title", "Home: closing headline", "Got an outlet and a few feet of floor? Let's talk.");
para("home.close.text", "Home: closing paragraph", "Tell us about your spot and we'll handle the rest.");
para("home.close.where", "Home: where to see a machine", "Want to see one first? Ours is at {{locations}}.");

// Questions (Home and Bring vending)
line("faq.label", "Questions: small line", "Good questions");
line("faq.home.title", "Questions: headline on Home", "Questions we hear a lot");
line("faq.host.title", "Questions: headline on Bring vending", "Before you ask");
para("faq.intro", "Questions: paragraph", "Something we didn't cover? Ask us. A real person will answer.");
faqs.forEach((f, i) => {
  line(`faq.${f.id}.q`, `Question ${i + 1}`, f.q, 70);
  para(`faq.${f.id}.a`, `Answer ${i + 1}`, f.a);
});

// About
line("about.label", "About: small line above the headline", "Meet the family behind the machines");
line("about.title", "About: main headline", "A family-owned business that delivers [[personalized attention]].");
para("about.p1", "About: first paragraph", "We're {{owners}}, and {{name}} is our family business in {{hometown}}. We put refrigerated smart AI vending machines in local businesses, then stock, watch and look after every one of them ourselves.");
para("about.p2", "About: second paragraph", "We stay small on purpose. It means we know every spot we serve, and every person who calls us gets one of us.");
line("about.caption", "About: words under the picture", "{{owners}}, {{hometown}}", 70);
line("about.attention.label", "About: small line above the four promises", "Personalized attention");
line("about.attention.title", "About: four promises headline", "We treat your spot like our own.");
family.attention.forEach((a, i) => {
  line(`attention.${a.id}.title`, `About: promise ${i + 1} title`, a.title);
  para(`attention.${a.id}.body`, `About: promise ${i + 1} text`, a.body);
});
line("about.what.label", "About: small line above what we do", "What we do");
line("about.what.title", "About: what we do headline", "Smart AI vending. That's it, and that's the point.");
para("about.what.p1", "About: what we do, first paragraph", "Every Oogum machine is a refrigerated glass-door smart machine. Customers tap a card or phone, the door unlocks, they grab what they want and checkout happens on its own. The machine keeps count of its stock and alerts us when something runs low.");
para("about.what.p2", "About: what we do, second paragraph", "It's a vending machine with more options: cold drinks, popular snacks and healthier picks, all in one place. It costs the host nothing.");
line("about.find.title", "About: find our machine", "Find our machine");
line("about.touch.title", "About: get in touch", "Get in touch");
para("about.touch.area", "About: where you serve", "Serving {{serviceArea}}: {{towns}} and nearby.");
para("about.note", "About: note from you", "\"Thanks for looking us up. If you've got a spot in mind, give us a call. One of us will pick up, and we'd love to meet you.\"");
line("about.note.sign", "About: names under the note", "Stephen and Nancy");
line("about.close.title", "About: closing headline", "Want to meet the family in person?");
para("about.close.text", "About: closing paragraph", "Tell us about your location and we'll come take a look. Free install, nothing to pay.");

// Bring vending
line("host.label", "Bring vending: small line above the headline", "Free to host. Family owned.");
line("host.title", "Bring vending: main headline", "Give your customers something cold to grab.");
para("host.intro", "Bring vending: opening paragraph", "Tell us a little about your spot and Stephen or Nancy will get back to you. We'll come take a look, and if it's a fit, we'll bring the machine. Rather talk? Call {{phone}}.");
hostSteps.forEach((s, i) => {
  line(`host.${s.id}.title`, `Bring vending: step ${i + 1} title`, s.title);
  para(`host.${s.id}.body`, `Bring vending: step ${i + 1} text`, s.body);
});

// Thank-you page
line("thanks.badge", "Thank you: small badge", "Thank you. Request received.");
line("thanks.title", "Thank you: headline", "We'll be in touch.");
para("thanks.text", "Thank you: paragraph", "Thanks for thinking of us. Stephen or Nancy will reach out within a couple of business days. If you picked a call time, watch for an email confirming it.");
para("thanks.call", "Thank you: call line", "Can't wait? Call or text {{phoneLink}}. One of us will pick up.");
line("thanks.bye", "Thank you: sign-off", "Talk soon,");
line("thanks.sign", "Thank you: names", "Stephen and Nancy");
line("thanks.button", "Thank you: button", "Back to home");

export const copyEntries: Readonly<Record<string, CopyEntry>> = copy;

export const photoEntries: Readonly<Record<string, PhotoEntry>> = {
  machine: { label: "Machine picture (Home)", src: "/machine-photo.png", alt: "An Oogum smart vending machine: a black glass-door fridge stocked with drinks and snacks", width: 462, height: 970 },
  owners: { label: "Picture of you two (Home and About)", src: "/owners.jpg", alt: "{{owners}} standing beside their Oogum smart vending machine", width: 1000, height: 1250 },
};

/** The pages the owners can open in Edit website. */
export const editablePages = [
  { slug: "home", label: "Home", path: "/" },
  { slug: "about", label: "About Us", path: "/about/" },
  { slug: "host", label: "Bring vending", path: "/host/" },
  { slug: "thanks", label: "Thank-you page", path: "/host/thanks/" },
] as const;
