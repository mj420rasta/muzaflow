import { Link } from "@tanstack/react-router";
import { AudioLines, Film, Play } from "lucide-react";
import Waveform from "@/components/studio/Waveform";

const STATUS_LABEL = {
  draft: "Szkic",
  writing: "Pisanie tekstu",
  composing: "Komponowanie",
  generating: "Generowanie",
  ready: "Gotowe",
  failed: "Błąd",
};

export default function ProjectCard({ kind, id, title, subtitle, status, gradient }) {
  const to = kind === "song" ? "/piosenki/$id" : "/teledyski/$id";
  const Icon = kind === "song" ? AudioLines : Film;

  return (
    <Link
      to={to}
      params={{ id }}
      className="group overflow-hidden rounded-[var(--radius)] border border-border/70 bg-card/50 transition-colors hover:border-foreground/25"
    >
      <div className="relative flex h-28 items-center justify-center" style={{ backgroundImage: gradient }}>
        <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-black/25 text-white backdrop-blur-sm">
          <Play className="ml-0.5 h-4 w-4" />
        </span>
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <Icon className="h-3.5 w-3.5" />
            {kind === "song" ? "Piosenka" : "Teledysk"}
          </span>
          <span
            className={
              status === "ready"
                ? "rounded-full bg-primary/15 px-2 py-0.5 text-[10px] text-primary"
                : status === "failed"
                  ? "rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] text-destructive"
                  : "rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground"
            }
          >
            {STATUS_LABEL[status] || status}
          </span>
        </div>
        <h3 className="truncate text-sm font-semibold">{title}</h3>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
          <Waveform className="h-4 flex-none text-foreground/25" animated={false} />
        </div>
      </div>
    </Link>
  );
}