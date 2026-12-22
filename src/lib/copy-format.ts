// How editable wording is written down, shared by the pages, the server checks
// and the hub's Edit website tab (so it must not import anything server-only).
//
//   {{phone}}        a fact kept in one place (Settings or site.ts), filled in when shown
//   [[more options]] the lime underline on a key phrase
export type Vars = Record<string, string>;

const TOKEN = /\{\{(\w+)\}\}/g;
const MARK = /\[\[(.+?)\]\]/g;

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** What a visitor reads, without any markup. */
export const toPlain = (raw: string, vars: Vars) => raw.replace(MARK, "$1").replace(TOKEN, (_, name: string) => vars[name] ?? "");

/** Safe HTML for the page. When editing, facts are locked so typing can't break them. */
export function toHtml(raw: string, vars: Vars, editing = false): string {
  return escapeHtml(raw)
    .replace(MARK, '<span class="mark">$1</span>')
    .replace(TOKEN, (_, token: string) => {
      const name = token === "phoneLink" ? "phone" : token;
      const value = escapeHtml(vars[name] ?? "");
      if (editing) return `<span data-var="${token}" contenteditable="false">${value}</span>`;
      if (token === "phoneLink") return `<a class="font-semibold text-ink underline" href="tel:${value}">${value}</a>`;
      return value;
    });
}

/** Tidies typed wording: one line, single spaces, only facts we know, no empty underline. */
export const tidy = (raw: string, vars: Vars) =>
  raw
    .replace(TOKEN, (all, name: string) => (name in vars ? all : ""))
    .replace(/\[\[\s*\]\]/g, "")
    .replace(/[\s\u00a0\u200b]+/g, " ")
    .trim();
