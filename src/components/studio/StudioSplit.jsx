import { Link } from "@tanstack/react-router";
import { ArrowUpRight, AudioLines, Film } from "lucide-react";
import Waveform from "@/components/studio/Waveform";

const STUDIOS = [
  {
    to: "/muzyka/nowy",
    icon: AudioLines,
    eyebrow: "Studio muzyki",
    title: "Tekst, muzyka i wokal",
    copy: "Od opisu do gotowej piosenki. Wybierz język, gatunek i głos — albo zostań przy instrumentalu.",
    points: ["Tekst z AI", "Muzyka do 3 minut", "Wokal lub instrumental", "Głosy wbudowane i własne"],
    accent: "from-primary/25 via-primary/5 to-transparent",
  },
  {
    to: "/wideo/nowy",
    icon: Film,
    eyebrow: "Studio wideo",
    title: "Teledysk do Twojego utworu",
    copy: "Gotowe schematy teledysków albo własne sceny z opisu i zdjęć. Dodaj swoje nagrania i połącz wszystko w klip.",
    points: ["6 schematów na start", "Sceny z opisu lub zdjęcia", "Własne wideo i foto", "Format 16:9 i 9:16"],
    accent: "from-accent/25 via-accent/5 to-transparent",
  },
];

export default function StudioSplit() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-4 pt-6 sm:px-8">
      <div className="grid gap-4 lg:grid-cols-2">
        {STUDIOS.map(({ to, icon: Icon, eyebrow, title, copy, points, accent }) => (
          <Link
            key={to}
            to={to}
            className="group relative overflow-hidden rounded-[calc(var(--radius)+0.4rem)] border border-border/70 bg-card/50 p-7 transition-colors hover:border-foreground/25 sm:p-9"
          >
            <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accent}`} aria-hidden="true" />
            <div className="relative flex flex-col gap-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">{eyebrow}</p>
                  <h2 className="display-title mt-3 text-3xl sm:text-4xl">{title}</h2>
                </div>
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full border border-border/80 bg-background/60 text-foreground">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{copy}</p>
              <ul className="flex flex-wrap gap-2">
                {points.map((point) => (
                  <li
                    key={point}
                    className="rounded-full border border-border/70 bg-background/40 px-3 py-1.5 text-xs text-muted-foreground"
                  >
                    {point}
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-border/60 pt-5">
                <Waveform className="h-6 text-foreground/30" />
                <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                  Otwórz studio
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}