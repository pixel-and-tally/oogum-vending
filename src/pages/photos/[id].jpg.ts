import type { APIRoute } from "astro";
import { readPhoto } from "../../lib/copy";

// Pictures the owners uploaded in the hub. A new picture gets a new id, so browsers can keep these for good.
export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const bytes = await readPhoto(params.id ?? "");
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
};
