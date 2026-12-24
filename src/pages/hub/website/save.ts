import type { APIRoute } from "astro";
import { MAX_PHOTO_BYTES, saveCopy, sendEditEmail, type CopyChanges } from "../../../lib/copy";

// Save button in Edit website. Signed-in owners only (src/middleware.ts).
export const prerender = false;

export const POST: APIRoute = async ({ request, locals, url }) => {
  let changes: CopyChanges;
  const files: Record<string, Uint8Array> = {};
  try {
    const form = await request.formData();
    changes = JSON.parse(String(form.get("changes")));
    if (!changes || typeof changes !== "object") throw new Error("no changes");
    for (const [name, value] of form) {
      if (!name.startsWith("photo:") || typeof value === "string") continue;
      if (value.size > MAX_PHOTO_BYTES) return Response.json({ ok: false, errors: { [name.slice(6)]: "That picture is too big. Try another one." } }, { status: 422 });
      files[name.slice(6)] = new Uint8Array(await value.arrayBuffer());
    }
  } catch {
    return Response.json({ ok: false, errors: {} }, { status: 400 });
  }

  const by = locals.user ?? "";
  const result = await saveCopy(changes, files, by);
  if (!result.ok) return Response.json(result, { status: 422 });
  if (result.before !== result.after) {
    try {
      await sendEditEmail(by, result.before, result.after, url.origin);
    } catch (err) {
      console.error("Edit website: email failed", err); // The save itself worked.
    }
  }
  return Response.json({ ok: true });
};
