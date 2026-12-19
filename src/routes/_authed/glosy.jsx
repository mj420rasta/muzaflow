import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { voicePreview } from "@/lib/studio-fns";
import { VOICES } from "@/lib/studio-data";
import VoiceCard from "@/components/studio/VoiceCard";
import VoiceForm from "@/components/studio/VoiceForm";
import VoiceProfileCard from "@/components/studio/VoiceProfileCard";
import PullToRefresh from "@/components/PullToRefresh";

export const Route = createFileRoute("/_authed/glosy")({
  head: () => ({ meta: [{ title: "Głosy — Studio Głos" }] }),
  component: VoicesPage,
});

function VoicesPage() {
  const [preview, setPreview] = useState({ id: "", url: "" });
  const [loading, setLoading] = useState("");

  const { data: profiles = [], refetch } = useQuery({
    queryKey: ["voice-profiles"],
    queryFn: async () => {
      const page = await base44.entities.VoiceProfile.list({ sort: "-created_date", limit: 50 });
      return page.items || [];
    },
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
                {profiles.map((profile) => (
                  <VoiceProfileCard key={profile.id} profile={profile} onChanged={refetch} />
                ))}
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