import { Link } from "@tanstack/react-router";
import { Image as ImageIcon, Mic, PenLine, Sparkles } from "lucide-react";
import { SOURCE_MODES } from "@/lib/studio-data";

const ICONS = { sparkles: Sparkles, pen: PenLine, image: ImageIcon, mic: Mic };

export default function ModeGrid() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="display-title text-3xl sm:text-4xl">Zacznij od tego, co już masz</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Cztery drogi do pierwszego utworu. Każda prowadzi do tego samego miejsca — gotowej piosenki.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SOURCE_MODES.map((mode) => {
          const Icon = ICONS[mode.icon];
          return (
            <Link
              key={mode.id}
              to="/muzyka/nowy"
              search={{ zrodlo: mode.id }}
              className="group relative flex flex-col justify-between gap-8 rounded-[var(--radius)] border border-border/70 bg-card/60 p-6 transition-colors hover:border-primary/50 hover:bg-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border/80 bg-secondary text-primary transition-colors group-hover:border-primary/40">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-base font-semibold">{mode.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mode.description}</p>
                <p className="mt-4 text-xs italic text-muted-foreground/70">{mode.hint}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}