import "server-only";
import { db } from "@/lib/supabase/admin";
import { colouringArt } from "@/lib/ai/gemini";

/** Width and height from a PNG header (JPEGs and anything odd count as square). */
function pngSize(b: Buffer): { w: number; h: number } | null {
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/**
 * Makes (once) the black-and-white colouring page for an episode from its cover,
 * keeping the cover's shape: 4:5 for new covers, square for the older ones.
 */
export async function ensureColouringPage(episodeId: string): Promise<string | null> {
  const { data: ep } = await db().from("episodes").select("art_path, colouring_path").eq("id", episodeId).single();
  if (!ep?.art_path) return null;
  if (ep.colouring_path) return ep.colouring_path as string;

  const { data: file, error } = await db().storage.from("shared").download(ep.art_path);
  if (error || !file) throw new Error(`Couldn't read the cover: ${error?.message ?? "missing"}`);
  const cover = Buffer.from(await file.arrayBuffer());
  const size = pngSize(cover);
  const ratio = size && size.h > size.w * 1.1 ? "4:5" : "1:1";

  const png = await colouringArt(cover, ratio);
  const path = `episodes/${episodeId}/colouring-${Date.now().toString(36)}.png`;
  const up = await db().storage.from("shared").upload(path, png, { contentType: "image/png", upsert: true });
  if (up.error) throw new Error(`Upload failed: ${up.error.message}`);
  await db().from("episodes").update({ colouring_path: path }).eq("id", episodeId);
  return path;
}
