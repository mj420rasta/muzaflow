import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { composeSong, createSong } from "@/lib/studio-fns";
import { useMyPlan } from "@/hooks/useMyPlan";
import { durationLabel } from "@/lib/plan-data";
import SourcePicker from "@/components/studio/SourcePicker";
import SongOptions, { voiceNoteFor } from "@/components/studio/SongOptions";
import GenerationOverlay from "@/components/studio/GenerationOverlay";
import PlanLimitCard from "@/components/plan/PlanLimitCard";

export const Route = createFileRoute("/_authed/muzyka/nowy")({
  validateSearch: (search) => ({
    zrodlo: typeof search.zrodlo === "string" ? search.zrodlo : undefined,
  }),
  head: () => ({ meta: [{ title: "Nowy utwór — Studio Głos" }] }),
  component: SongStudioPage,
});

const MODES = ["opis", "tekst", "zdjecie", "zanuc"];

function SongStudioPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({
    sourceType: MODES.includes(search.zrodlo) ? search.zrodlo : "opis",
    brief: "",
    ownLyrics: "",
    imageUri: "",
    humUri: "",
    language: "pl",
    genre: "Rap i hip-hop",
    mood: "Energetyczny",
    theme: "",
    customPrompt: "",
    durationSeconds: 60,
    instrumental: false,
    voiceId: "river",
  }));
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const { data: plan } = useMyPlan();
  const maxDuration = plan ? plan.maxDuration : 180;
  const blocked = !!plan && !plan.canCreateSong;

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const { data: profiles = [] } = useQuery({
    queryKey: ["voice-profiles"],
    queryFn: async () => {
      const page = await base44.entities.VoiceProfile.list({ sort: "-created_date", limit: 50 });
      return page.items || [];
    },
  });

  const missing =
    form.sourceType === "opis"
      ? form.brief.trim().length < 5
      : form.sourceType === "tekst"
        ? form.ownLyrics.trim().length < 10
        : form.sourceType === "zdjecie"
          ? !form.imageUri
          : !form.humUri;

  const limitMessage =
    "Wykorzystałeś darmowy utwór — darmowe konto pozwala na jeden. Wybierz plan w cenniku, żeby tworzyć kolejne.";

  const submit = async () => {
    if (missing || phase !== "idle") return;
    if (blocked) {
      setError(limitMessage);
      return;
    }
    setError("");
    setPhase("writing");

    let record;
    try {
      record = await createSong({
        data: {
          sourceType: form.sourceType,
          brief: form.brief.trim() || undefined,
          ownLyrics: form.ownLyrics.trim() || undefined,
          imageUri: form.imageUri || undefined,
          humUri: form.humUri || undefined,
          language: form.language,
          genre: form.genre,
          mood: form.mood,
          theme: form.theme || undefined,
          customPrompt: form.customPrompt.trim() || undefined,
          durationSeconds: Math.min(form.durationSeconds, maxDuration),
          instrumental: form.instrumental,
          voiceNote: form.instrumental ? undefined : voiceNoteFor(form.voiceId, profiles),
          voiceProfileId:
            !form.instrumental && profiles.some((item) => item.id === form.voiceId && item.elevenlabs_voice_id)
              ? form.voiceId
              : undefined,
        },
      });
    } catch (err) {
      setPhase("idle");
      await queryClient.invalidateQueries({ queryKey: ["my-plan"] });
      const limitHit = blocked || String(err?.message || err || "").includes("LIMIT_UTWOROW");
      setError(limitHit ? limitMessage : "Nie udało się napisać tekstu. Spróbuj jeszcze raz.");
      return;
    }

    queryClient.invalidateQueries({ queryKey: ["my-plan"] });
    setPhase("composing");
    try {
      await composeSong({ data: { id: record.id } });
    } catch {
      // The song page shows the retry button with the reason.
    }
    navigate({ to: "/piosenki/$id", params: { id: record.id } });
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="eyebrow">Studio muzyki</p>
      <h1 className="display-title mt-4 text-4xl sm:text-5xl">Nowy utwór</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Wybierz punkt startu, ustaw brzmienie i pozwól nam napisać tekst oraz skomponować muzykę.
        Wszystko możesz potem poprawić.
      </p>

      <PlanLimitCard plan={plan} className="mt-6" />

      {blocked ? (
        <div className="mt-4 rounded-[var(--radius)] border border-primary/40 bg-primary/5 px-5 py-4">
          <p className="text-sm font-medium">Wykorzystałeś darmowy utwór</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Darmowe konto pozwala na jeden utwór. W planach dostajesz kolejne utwory i dłuższe kompozycje.
          </p>
          <Link
            to="/cennik"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Zobacz plany
          </Link>
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col gap-4">
          <SourcePicker form={form} set={set} />

          <div className="panel p-6 sm:p-8">
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border border-border/70 px-3 py-1">{form.genre}</span>
              <span className="rounded-full border border-border/70 px-3 py-1">{form.mood}</span>
              <span className="rounded-full border border-border/70 px-3 py-1">
                {durationLabel(form.durationSeconds)}
              </span>
              <span className="rounded-full border border-border/70 px-3 py-1">
                {form.instrumental ? "instrumental" : "z wokalem"}
              </span>
              {form.theme ? (
                <span className="rounded-full border border-border/70 px-3 py-1">{form.theme}</span>
              ) : null}
              {form.customPrompt.trim() ? (
                <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-primary">
                  własny prompt
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={submit}
              disabled={missing || phase !== "idle"}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              {phase === "idle" ? <Sparkles className="h-4 w-4" /> : <Loader2 className="h-4 w-4 animate-spin" />}
              Napisz tekst i muzykę
            </button>

            {missing ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Uzupełnij pole powyżej, żeby zacząć — wystarczy jedno zdanie.
              </p>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                Utwór trafi do projektów. Możesz go wtedy wydać albo zrobić do niego teledysk.
              </p>
            )}
            {error ? (
              <p className="mt-2 text-xs text-destructive">
                {error}{" "}
                <Link to="/cennik" className="font-semibold text-primary underline underline-offset-2">
                  Zobacz plany
                </Link>
              </p>
            ) : null}
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <SongOptions form={form} set={set} profiles={profiles} maxDuration={maxDuration} />
        </div>
      </div>

      <GenerationOverlay phase={phase} />
    </div>
  );
}