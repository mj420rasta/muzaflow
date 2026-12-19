import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Film, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { createVideoProject } from "@/lib/studio-fns";
import { VIDEO_TEMPLATES } from "@/lib/studio-data";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/wideo/nowy")({
  validateSearch: (search) => ({
    szablon: typeof search.szablon === "string" ? search.szablon : undefined,
    utwor: typeof search.utwor === "string" ? search.utwor : undefined,
  }),
  head: () => ({ meta: [{ title: "Nowy teledysk — Studio Głos" }] }),
  component: VideoStudioPage,
});

function VideoStudioPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [templateId, setTemplateId] = useState(search.szablon || "portret");
  const [title, setTitle] = useState("Mój teledysk");
  const [aspect, setAspect] = useState("16:9");
  const [songId, setSongId] = useState(search.utwor || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: songs = [] } = useQuery({
    queryKey: ["songs"],
    queryFn: async () => {
      const page = await base44.entities.SongProject.list({ sort: "-created_date", limit: 40 });
      return page.items || [];
    },
  });

  const selected = VIDEO_TEMPLATES.find((template) => template.id === templateId);

  const create = async () => {
    setBusy(true);
    setError("");
    const song = songs.find((item) => item.id === songId);
    try {
      const project = await createVideoProject({
        data: {
          title: title.trim() || "Mój teledysk",
          templateId,
          aspectRatio: aspect,
          audioUrl: song?.audio_url || undefined,
          songProjectId: song?.id || undefined,
        },
      });
      navigate({ to: "/teledyski/$id", params: { id: project.id } });
    } catch {
      setError("Nie udało się utworzyć projektu. Spróbuj ponownie.");
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="eyebrow">Studio wideo</p>
      <h1 className="display-title mt-4 text-4xl sm:text-5xl">Nowy teledysk</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Wybierz schemat, a potem dodaj sceny — z opisu, ze zdjęcia albo z własnego nagrania.
      </p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="panel p-6 sm:p-8">
          <h2 className="display-title text-2xl">Schemat</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {VIDEO_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => {
                  setTemplateId(template.id);
                  setAspect(template.aspect === "21:9" ? "16:9" : template.aspect);
                }}
                className={cn(
                  "overflow-hidden rounded-xl border text-left transition-colors",
                  templateId === template.id
                    ? "border-primary/70 ring-1 ring-primary/40"
                    : "border-border/70 hover:border-foreground/30",
                )}
              >
                <div className="h-20 w-full" style={{ backgroundImage: template.gradient }} aria-hidden="true" />
                <div className="p-4">
                  <h3 className="text-sm font-semibold">{template.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{template.description}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground/70">
                    {template.tags
                      .map((tag) => (templateId === template.id && /^\d+:\d+$/.test(tag) ? aspect : tag))
                      .join(" · ")}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <section className="panel flex flex-col gap-5 p-6">
            <label className="flex flex-col gap-2">
              <span className="text-sm">Tytuł teledysku</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="w-full rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none focus:border-primary/60"
              />
            </label>

            <div>
              <span className="text-sm">Format</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[
                  { value: "16:9", label: "16:9 poziomo" },
                  { value: "9:16", label: "9:16 do rolek" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setAspect(option.value)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-xs transition-colors",
                      aspect === option.value
                        ? "border-primary/60 bg-primary/10 text-foreground"
                        : "border-border/70 text-muted-foreground hover:border-foreground/30",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-sm">Ścieżka dźwiękowa</span>
              <Select
                value={songId || "none"}
                onValueChange={(value) => setSongId(value === "none" ? "" : value)}
              >
                <SelectTrigger
                  aria-label="Ścieżka dźwiękowa"
                  className="h-auto w-full rounded-xl border-border bg-background px-4 py-3 text-sm focus:border-primary/60 focus:ring-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="none">Bez muzyki (tylko obraz)</SelectItem>
                  {songs
                    .filter((song) => song.audio_url)
                    .map((song) => (
                      <SelectItem key={song.id} value={song.id}>
                        {song.title}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 text-xs leading-relaxed text-muted-foreground">
              <p className="text-sm text-foreground">{selected?.title}</p>
              <p className="mt-1">
                Format: <span className="text-foreground">{aspect === "9:16" ? "9:16 pionowo" : `${aspect} poziomo`}</span>
              </p>
              <p className="mt-1">
                {selected?.tags
                  .map((tag) => (/^\d+:\d+$/.test(tag) ? aspect : tag))
                  .join(" · ")}
              </p>
              <p className="mt-2">Sceny dodasz w projekcie — każda to 5 sekund obrazu.</p>
            </div>

            <button
              type="button"
              onClick={create}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
              Utwórz projekt teledysku
            </button>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
          </section>
        </aside>
      </div>
    </div>
  );
}