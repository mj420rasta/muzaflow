import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Film, Loader2, Mic2, RefreshCw, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { composeSong, deleteProject, updateSong } from "@/lib/studio-fns";
import { generateVocal } from "@/lib/elevenlabs-fns";
import { LANGUAGES } from "@/lib/studio-data";
import { useMyPlan } from "@/hooks/useMyPlan";
import useSignedUrl from "@/hooks/useSignedUrl";
import { durationLabel } from "@/lib/plan-data";
import BackButton from "@/components/BackButton";

export const Route = createFileRoute("/_authed/piosenki/$id")({
  head: () => ({ meta: [{ title: "Utwór — Studio Głos" }] }),
  component: SongPage,
});

const LANGUAGE_LABEL = Object.fromEntries(LANGUAGES.map((language) => [language.code, language.label]));

function SongPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: song, isLoading, refetch } = useQuery({
    queryKey: ["song", id],
    queryFn: () => base44.entities.SongProject.get(id),
  });

  const [title, setTitle] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [vocalBusy, setVocalBusy] = useState(false);
  const [vocalMessage, setVocalMessage] = useState("");
  const { data: plan } = useMyPlan();
  const vocalUrl = useSignedUrl(song?.vocal_uri || "");

  useEffect(() => {
    if (!song) return;
    setTitle(song.title || "");
    setLyrics(song.lyrics || "");
    setCustomPrompt(song.custom_prompt || "");
  }, [song?.id, song?.updated_date]);

  const regenerateLocked = !!plan && !plan.canRegenerate && !!song?.audio_url;

  const saveMutation = useMutation({
    mutationFn: (patch) => updateSong({ data: { id, ...patch } }),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: ["song", id] });
      const previous = queryClient.getQueryData(["song", id]);
      queryClient.setQueryData(["song", id], (old) => (old ? { ...old, ...patch } : old));
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(["song", id], context.previous);
      setMessage("Nie udało się zapisać zmian.");
    },
    onSuccess: () => setMessage("Zapisane."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["song", id] }),
  });

  const save = () => {
    setMessage("");
    saveMutation.mutate({ title, lyrics, customPrompt });
  };

  const regenerate = async () => {
    if (regenerateLocked) {
      setMessage("Nowe wersje utworu są dostępne w planach płatnych.");
      return;
    }
    setBusy("compose");
    setMessage("");
    try {
      await composeSong({ data: { id } });
      await refetch();
    } catch {
      setMessage("Generowanie się nie powiodło. Spróbuj ponownie.");
    } finally {
      setBusy("");
      refetch();
    }
  };

  const runVocal = async () => {
    setVocalBusy(true);
    setVocalMessage("");
    try {
      await generateVocal({ data: { id } });
      await refetch();
    } catch (err) {
      const code = String(err?.message || "");
      setVocalMessage(
        code.includes("BRAK_KLONU_ELEVENLABS") || code.includes("BRAK_PROFILU_GLOSU")
          ? "Ten utwór nie jest powiązany z profilem głosu z klonem ElevenLabs."
          : "Nie udało się wygenerować wokalu. Spróbuj ponownie.",
      );
    } finally {
      setVocalBusy(false);
    }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await deleteProject({ data: { kind: "song", id } });
      navigate({ to: "/projekty" });
    } catch {
      setMessage("Nie udało się usunąć utworu.");
      setBusy("");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-5 py-20 text-sm text-muted-foreground sm:px-8">
        <Loader2 className="h-4 w-4 animate-spin" /> Wczytuję utwór…
      </div>
    );
  }

  if (!song) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <p className="text-sm text-muted-foreground">Nie znaleziono utworu.</p>
        <Link to="/projekty" className="mt-4 inline-block text-sm text-primary">
          Wróć do projektów
        </Link>
      </div>
    );
  }

  const composing = busy === "compose" || song.status === "composing";

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <BackButton label="Projekty" fallback="/projekty" />

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="flex flex-col gap-4">
          <section className="panel p-6 sm:p-8">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="display-title w-full bg-transparent text-3xl outline-none sm:text-4xl"
              aria-label="Tytuł utworu"
            />
            <p className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border border-border/70 px-3 py-1">
                {LANGUAGE_LABEL[song.language] || song.language}
              </span>
              <span className="rounded-full border border-border/70 px-3 py-1">{song.genre || "—"}</span>
              <span className="rounded-full border border-border/70 px-3 py-1">{song.mood || "—"}</span>
              <span className="rounded-full border border-border/70 px-3 py-1">
                {song.instrumental ? "instrumental" : "z wokalem"}
              </span>
            </p>

            <div className="mt-6">
              {song.audio_url ? (
                <audio controls src={song.audio_url} className="w-full" />
              ) : composing ? (
                <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-secondary/40 px-4 py-4 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Komponujemy muzykę i wokal — to może potrwać do minuty.
                </div>
              ) : (
                <div className="rounded-xl border border-border/70 bg-secondary/30 px-4 py-4">
                  <p className="text-sm text-muted-foreground">
                    {song.status === "failed"
                      ? song.error_message || "Ostatnie generowanie się nie powiodło."
                      : "Ten utwór nie ma jeszcze muzyki."}
                  </p>
                  <button
                    type="button"
                    onClick={regenerate}
                    disabled={!!busy}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" /> Wygeneruj muzykę
                  </button>
                </div>
              )}
            </div>
          </section>

          {song.voice_profile_id || song.vocal_uri || ["generating", "ready", "failed"].includes(song.vocal_status) ? (
            <section className="panel p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="display-title text-2xl">Wokal ElevenLabs</h2>
                <span
                  className={
                    song.vocal_status === "ready"
                      ? "rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                      : song.vocal_status === "failed"
                        ? "rounded-full border border-destructive/40 px-2.5 py-0.5 text-[11px] text-destructive"
                        : "rounded-full border border-border/70 px-2.5 py-0.5 text-[11px] text-muted-foreground"
                  }
                >
                  {song.vocal_status === "ready"
                    ? "Gotowy"
                    : song.vocal_status === "generating"
                      ? "Generuję…"
                      : song.vocal_status === "failed"
                        ? "Błąd"
                        : "Nie wygenerowano"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Osobna ścieżka wokalna z głosem sklonowanym w ElevenLabs. ElevenLabs czyta tekst utworu —
                podkład muzyczny nadal tworzy silnik MuzaFlow, więc możesz zmiksować oba pliki.
              </p>

              {song.vocal_status === "generating" ? (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-border/70 bg-secondary/40 px-4 py-4 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Generuję wokal z ElevenLabs…
                </div>
              ) : null}

              {vocalUrl ? (
                <>
                  <audio controls src={vocalUrl} className="mt-4 w-full" />
                  <a
                    href={vocalUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="mt-3 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs text-foreground transition-colors hover:border-primary/60"
                  >
                    <Download className="h-3.5 w-3.5 text-primary" /> Pobierz wokal
                  </a>
                </>
              ) : null}

              {song.vocal_status === "failed" && song.vocal_error ? (
                <p className="mt-3 text-xs text-destructive">{song.vocal_error}</p>
              ) : null}

              {song.vocal_status !== "generating" ? (
                <button
                  type="button"
                  onClick={runVocal}
                  disabled={vocalBusy}
                  className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/50 px-4 py-2 text-sm text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
                >
                  {vocalBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic2 className="h-4 w-4" />}
                  {song.vocal_uri ? "Wygeneruj wokal ponownie" : "Wygeneruj wokal"}
                </button>
              ) : null}
              {vocalMessage ? <p className="mt-2 text-xs text-destructive">{vocalMessage}</p> : null}
            </section>
          ) : null}

          <section className="panel p-6 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="display-title text-2xl">Tekst</h2>
              <button
                type="button"
                onClick={save}
                disabled={!!busy || saveMutation.isPending}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-primary/60 disabled:opacity-50"
              >
                {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Zapisz zmiany
              </button>
            </div>
            <textarea
              value={lyrics}
              onChange={(event) => setLyrics(event.target.value)}
              rows={16}
              placeholder="[Verse 1]…"
              className="mt-4 w-full resize-y rounded-xl border border-border bg-secondary/30 px-4 py-3 text-sm leading-relaxed outline-none focus:border-primary/60"
            />
            {message ? <p className="mt-3 text-xs text-muted-foreground">{message}</p> : null}
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <section className="panel p-6">
            <p className="eyebrow">Dalej</p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/wideo/nowy"
                search={{ utwor: song.id }}
                className="inline-flex items-center justify-between gap-3 rounded-xl border border-border/70 px-4 py-3 text-sm transition-colors hover:border-primary/60"
              >
                <span className="inline-flex items-center gap-2">
                  <Film className="h-4 w-4 text-accent" /> Zrób teledysk
                </span>
                <span aria-hidden="true">→</span>
              </Link>

              {song.audio_url ? (
                <a
                  href={song.audio_url}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="inline-flex items-center justify-between gap-3 rounded-xl border border-border/70 px-4 py-3 text-sm transition-colors hover:border-primary/60"
                >
                  <span className="inline-flex items-center gap-2">
                    <Download className="h-4 w-4 text-primary" /> Pobierz plik audio
                  </span>
                  <span aria-hidden="true">↗</span>
                </a>
              ) : null}

              <button
                type="button"
                onClick={regenerate}
                disabled={!!busy || regenerateLocked}
                className="inline-flex items-center gap-2 rounded-xl border border-border/70 px-4 py-3 text-left text-sm transition-colors hover:border-primary/60 disabled:opacity-50"
              >
                {composing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                {song.audio_url ? "Wygeneruj nową wersję" : "Wygeneruj muzykę"}
              </button>

              {regenerateLocked ? (
                <p className="px-1 text-xs text-muted-foreground">
                  Nowe wersje utworu są dostępne w planach płatnych.{" "}
                  <Link to="/cennik" className="text-primary">
                    Cennik
                  </Link>
                </p>
              ) : null}

              <button
                type="button"
                onClick={remove}
                disabled={!!busy}
                className="inline-flex items-center gap-2 rounded-xl border border-border/70 px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" /> Usuń utwór
              </button>
            </div>
          </section>

          <section className="panel p-6">
            <p className="eyebrow">Skąd powstał</p>
            <p className="mt-3 text-sm text-muted-foreground">
              {song.source_type === "opis"
                ? "Z opisu"
                : song.source_type === "tekst"
                  ? "Z własnego tekstu"
                  : song.source_type === "zdjecie"
                    ? "Ze zdjęcia"
                    : "Z nucenia"}
            </p>
            {song.brief ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground/80">„{song.brief}”</p> : null}
            {song.style ? (
              <>
                <p className="eyebrow mt-6">Brzmienie</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{song.style}</p>
              </>
            ) : null}
            <p className="eyebrow mt-6">Własny prompt</p>
            <textarea
              value={customPrompt}
              onChange={(event) => setCustomPrompt(event.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Dodaj własne wskazówki brzmienia…"
              className="mt-2 w-full resize-none rounded-xl border border-border bg-secondary/40 px-3 py-2 text-xs leading-relaxed outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
            />
            <p className="mt-6 text-xs text-muted-foreground">
              Długość: {durationLabel(Math.round(song.duration_seconds || 0))}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}