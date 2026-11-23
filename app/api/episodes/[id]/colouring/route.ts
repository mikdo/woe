import { requireFamily, db, publicUrl } from "@/lib/supabase/admin";
import { ensureColouringPage } from "@/lib/colouring";
import type { Script } from "@/lib/types";

export const maxDuration = 120;

/** The episode's colouring-in page, made from its cover the first time anyone asks (older episodes don't have one yet). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireFamily(req);
  if (auth instanceof Response) return auth;
  const { id } = await ctx.params;

  const { data: ep } = await db().from("episodes").select("id, title, question, status, shared, created_by_family, script").eq("id", id).single();
  if (!ep) return Response.json({ error: "Not found" }, { status: 404 });
  const { data: inLib } = await db()
    .from("family_library")
    .select("episode_id")
    .eq("family_id", auth.family.id)
    .eq("episode_id", id)
    .maybeSingle();
  const allowed = (ep.shared && ep.status === "ready") || ep.created_by_family === auth.family.id || Boolean(inLib);
  if (!allowed) return Response.json({ error: "Not found" }, { status: 404 });

  try {
    const path = await ensureColouringPage(id);
    if (!path) return Response.json({ error: "This episode doesn't have a picture yet" }, { status: 409 });
    const activities = ((ep.script as Script | null)?.activities ?? []).slice(0, 3);
    return Response.json({ url: publicUrl(path), title: ep.title ?? ep.question, activities });
  } catch (e) {
    console.error("colouring page failed", id, e);
    return Response.json({ error: "Couldn't draw the colouring page. Try again in a minute." }, { status: 502 });
  }
}
