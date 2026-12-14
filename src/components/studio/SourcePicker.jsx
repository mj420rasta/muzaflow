import { Image as ImageIcon, Mic, PenLine, Sparkles } from "lucide-react";
import { SOURCE_MODES } from "@/lib/studio-data";
import { cn } from "@/lib/utils";
import AudioCapture from "@/components/studio/AudioCapture";
import ImageDrop from "@/components/studio/ImageDrop";

const ICONS = { sparkles: Sparkles, pen: PenLine, image: ImageIcon, mic: Mic };

export default function SourcePicker({ form, set }) {
  return (
    <section className="panel p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="display-title text-2xl">Skąd pomysł</h2>
        <span className="text-xs text-muted-foreground">1 z 4 dróg</span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SOURCE_MODES.map((mode) => {
          const Icon = ICONS[mode.icon];
          const active = form.sourceType === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => set({ sourceType: mode.id })}
              className={cn(
                "flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-sm transition-colors",
                active
                  ? "border-primary/60 bg-primary/10 text-foreground"
                  : "border-border/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-primary" : "")} />
              {mode.title}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {form.sourceType === "opis" ? (
          <label className="block">
            <span className="text-sm text-muted-foreground">O czym ma być utwór?</span>
            <textarea
              value={form.brief}
              onChange={(event) => set({ brief: event.target.value })}
              rows={4}
              placeholder="np. rap o tym, jak ciężko wstaje się rano, ale mimo wszystko idziesz dalej"
              className="mt-2 w-full resize-none rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary/60"
            />
          </label>
        ) : null}

        {form.sourceType === "tekst" ? (
          <label className="block">
            <span className="text-sm text-muted-foreground">Twój tekst — dopiszemy do niego muzykę</span>
            <textarea
              value={form.ownLyrics}
              onChange={(event) => set({ ownLyrics: event.target.value })}
              rows={8}
              placeholder={"Wklej zwrotkę albo cały tekst.\nMożesz użyć [Refren] i [Zwrotka]."}
              className="mt-2 w-full resize-none rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm leading-relaxed outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary/60"
            />
          </label>
        ) : null}

        {form.sourceType === "zdjecie" ? (
          <div className="flex flex-col gap-3">
            <span className="text-sm text-muted-foreground">Zdjęcie lub obraz, który opowie historię utworu</span>
            <ImageDrop uri={form.imageUri} onChange={(uri) => set({ imageUri: uri })} />
            <input
              value={form.brief}
              onChange={(event) => set({ brief: event.target.value })}
              placeholder="Opcjonalnie: dopisz, co jest dla Ciebie w tym zdjęciu ważne"
              className="w-full rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
            />
          </div>
        ) : null}

        {form.sourceType === "zanuc" ? (
          <div className="flex flex-col gap-3">
            <span className="text-sm text-muted-foreground">
              Zanuć melodię albo nagraj fragment wokalu — wyciągniemy z niego pomysł na utwór
            </span>
            <AudioCapture uri={form.humUri} onChange={(uri) => set({ humUri: uri })} />
            <input
              value={form.brief}
              onChange={(event) => set({ brief: event.target.value })}
              placeholder="Opcjonalnie: opisz nastrój nagrania, np. spokojna ballada"
              className="w-full rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}