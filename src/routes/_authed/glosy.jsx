import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mic2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { voicePreview } from "@/lib/studio-fns";
import { VOICES } from "@/lib/studio-data";
import VoiceCard from "@/components/studio/VoiceCard";
import VoiceForm from "@/components/studio/VoiceForm";
import PullToRefresh from "@/components/PullToRefresh";

export const Route = createFileRoute("/_authed/glosy")({
  head: () => ({ meta: [{ title: "Głosy — Studio Głos" }] }),
  component: VoicesPage,
});

function VoicesPage() {
  const [preview, setPreview] = useState({ id: "", url: "" });
  const [loading, setLoading] = useState("");

  const queryClient = useQueryClient();
  const { data: profiles = [], refetch } = useQuery({
    queryKey: ["voice-profiles"],
    queryFn: async () => {
      const page = await base44.entities.VoiceProfile.list({ sort: "-created_date", limit: 50 });
      return page.items || [];
    },
  });

  const removeVoice = useMutation({
    mutationFn: (id) => base44.entities.VoiceProfile.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["voice-profiles"] });
      const previous = queryClient.getQueryData(["voice-profiles"]);
      queryClient.setQueryData(["voice-profiles"], (old = []) => old.filter((item) => item.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["voice-profiles"], context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["voice-profiles"] }),
  });

  const play = async (voice) => {
    setLoading(voice);
    setPreview({ id: voice, url: "" });
    try {
      const result = await voicePreview({ data: { voice } });
      setPreview({ id: voice, url: result?.url || "" });
    } catch {
      setPreview({ id: "", url: "" });
    } finally {
      setLoading("");
    }
  };

  return (
    <PullToRefresh onRefresh={refetch}>
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="eyebrow">Głosy</p>
      <h1 className="display-title mt-4 text-4xl sm:text-5xl">Czyjś głos w Twoim utworze</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Wbudowane głosy są gotowe od razu. Własny głos tworzysz z opisu barwy i próbek nagrania. Po 24
        godzinach od utworzenia sprawdzimy profil: przy co najmniej 10 próbkach będzie gotowy do produkcji.
      </p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-4">
          <section>
            <h2 className="text-lg font-semibold">Wbudowane</h2>
            <div className="mt-3 flex flex-col gap-2">
              {VOICES.map((voice) => (
                <VoiceCard
                  key={voice.id}
                  voice={voice}
                  previewUrl={preview.id === voice.id ? preview.url : ""}
                  loading={loading === voice.id}
                  onPreview={play}
                  onStop={() => setPreview({ id: "", url: "" })}
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold">Twoje głosy</h2>
            {profiles.length ? (
              <div className="mt-3 flex flex-col gap-2">
                {profiles.map((profile) => {
                  const sampleCount =
                    (Array.isArray(profile.samples) ? profile.samples.filter(Boolean).length : 0) ||
                    (profile.sample_uri ? 1 : 0);
                  const ready = profile.status === "Ready for Production";
                  return (
                  <article key={profile.id} className="panel flex items-start justify-between gap-4 p-5">
                    <div>
                      <h3 className="inline-flex items-center gap-2 text-base font-semibold">
                        <Mic2 className="h-4 w-4 text-primary" />
                        {profile.name}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {profile.gender}
                        {profile.tags?.length ? ` · ${profile.tags.join(", ")}` : ""}
                      </p>
                      {profile.description ? (
                        <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground/80">
                          {profile.description}
                        </p>
                      ) : null}
                      {profile.voice_signature ? (
                        <p className="mt-2 max-w-md text-xs leading-relaxed text-primary/90">
                          Klon głosu: {profile.voice_signature}
                        </p>
                      ) : null}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-border/70 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                          {sampleCount}/10 próbek
                        </span>
                        <span
                          className={
                            ready
                              ? "rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                              : "rounded-full border border-border/70 px-2.5 py-0.5 text-[11px] text-muted-foreground"
                          }
                        >
                          {ready ? "Ready for Production" : "Draft"}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground/60">
                          {profile.kind === "recorded" ? "z próbkami nagrania" : "z opisu"}
                        </span>
                      </div>
                      {ready ? (
                        <p className="mt-2 text-xs text-emerald-300">
                          Możesz używać tego głosu w nowych projektach.
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Status sprawdzimy 24 godziny po utworzeniu profilu — przy co najmniej 10 próbkach
                          stanie się gotowy do produkcji.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeVoice.mutate(profile.id)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-destructive sm:h-auto sm:w-auto"
                      aria-label="Usuń głos"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 rounded-xl border border-dashed border-border/80 px-5 py-6 text-sm text-muted-foreground">
                Nie masz jeszcze własnego głosu. Opisz go obok — pojawi się na liście przy tworzeniu utworu.
              </p>
            )}
          </section>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <VoiceForm onCreated={refetch} />
        </div>
      </div>
    </div>
    </PullToRefresh>
  );
}