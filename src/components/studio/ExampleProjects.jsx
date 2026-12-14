import { Play } from "lucide-react";
import { EXAMPLE_PROJECTS } from "@/lib/studio-data";
import Waveform from "@/components/studio/Waveform";

export default function ExampleProjects() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="display-title text-3xl sm:text-4xl">Tak wyglądają gotowe projekty</h2>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Przykłady</p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {EXAMPLE_PROJECTS.map((project) => (
          <article key={project.id} className="overflow-hidden rounded-[var(--radius)] border border-border/70 bg-card/50">
            <div className="relative flex h-36 items-center justify-center" style={{ backgroundImage: project.gradient }}>
              <div className="absolute inset-0 bg-black/25" aria-hidden="true" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur-sm">
                <Play className="ml-0.5 h-4 w-4" />
              </span>
            </div>
            <div className="flex flex-col gap-2 p-5">
              <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{project.kind}</span>
              <h3 className="text-base font-semibold">{project.title}</h3>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">{project.meta}</span>
                <Waveform className="h-4 text-primary/60" animated={false} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}