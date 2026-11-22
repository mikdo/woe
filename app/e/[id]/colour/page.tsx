"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/supabase/browser";
import { useSession } from "@/lib/hooks";
import { ArrowLeft, DownloadSimple, Palette, Printer } from "@phosphor-icons/react";

/** A printable colouring-in page of the episode's cover. Made on first visit for older episodes. */
export default function ColouringPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { session, loading } = useSession();
  const userId = session?.user.id;
  const [page, setPage] = useState<{ url: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (loading || !userId) return;
    let live = true;
    api<{ url: string; title: string }>(`/api/episodes/${id}/colouring`, { method: "POST" })
      .then((p) => live && setPage(p))
      .catch((e) => live && setError(e instanceof Error ? e.message : "Something went wrong"));
    return () => {
      live = false;
    };
  }, [id, loading, userId, attempt]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 bg-cream p-4" style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}>
      <style>{`
        @page { size: A4 portrait; margin: 12mm; }
        @media print {
          body * { visibility: hidden !important; }
          .print-sheet, .print-sheet * { visibility: visible !important; }
          .print-sheet { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6mm; background: white; }
          .print-sheet img { max-height: 245mm; max-width: 100%; width: auto; box-shadow: none !important; border: 0 !important; border-radius: 0 !important; }
        }
      `}</style>

      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={() => (window.history.length > 1 ? router.back() : router.push(`/e/${id}`))}
          className="press grid h-11 w-11 place-items-center rounded-full bg-white shadow"
          aria-label="Back"
        >
          <ArrowLeft size={20} weight="bold" />
        </button>
        <h1 className="flex items-center gap-2 text-lg font-bold">
          <Palette size={22} weight="fill" className="text-ember" /> Colour it in
        </h1>
        <span className="h-11 w-11" aria-hidden />
      </div>

      {!page && !error && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="skeleton aspect-[4/5] w-full max-w-sm rounded-3xl" />
          <p className="font-semibold text-slate-500">Otto is tracing the picture… (the first time takes about 20 seconds)</p>
        </div>
      )}

      {error && (
        <div className="card space-y-3 text-center">
          <p className="font-semibold">{error}</p>
          <button className="btn-soft" onClick={() => { setError(null); setAttempt((a) => a + 1); }}>Try again</button>
        </div>
      )}

      {page && (
        <>
          <div className="print-sheet flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={page.url} alt={`Colouring page: ${page.title}`} className="w-full rounded-3xl bg-white shadow-lg ring-1 ring-orange-100" />
            <p className="text-center font-display text-sm font-semibold text-slate-500">
              {page.title} · Can you find Cheko? · WOE! What On Earth?
            </p>
          </div>
          <div className="flex justify-center gap-3 print:hidden">
            <button className="btn-primary" onClick={() => window.print()}>
              <Printer size={20} weight="bold" /> Print
            </button>
            <a className="btn-soft" href={page.url} download={`${page.title} colouring page.png`} target="_blank" rel="noreferrer">
              <DownloadSimple size={20} weight="bold" /> Save
            </a>
          </div>
        </>
      )}
    </main>
  );
}
