import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { VIDEO_TEMPLATES } from "@/lib/studio-data";

export default function TemplateStrip() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Schematy teledysków</p>
          <h2 className="display-title mt-3 text-3xl sm:text-4xl">Zacznij od sprawdzonego pomysłu</h2>
        </div>
        <Link
          to="/wideo/nowy"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Wszystkie schematy
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {VIDEO_TEMPLATES.slice(0, 6).map((template) => (
          <Link
            key={template.id}
            to="/wideo/nowy"
            search={{ szablon: template.id }}
            className="group overflow-hidden rounded-[var(--radius)] border border-border/70 bg-card/50 transition-colors hover:border-foreground/25"
          >
            <div
              className="relative h-32 w-full"
              style={{ backgroundImage: template.gradient }}
              aria-hidden="true"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
              <span className="absolute bottom-3 left-4 rounded-full bg-black/40 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-white/85 backdrop-blur-sm">
                {template.tags[1]}
              </span>
            </div>
            <div className="flex flex-col gap-2 p-5">
              <h3 className="text-base font-semibold">{template.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{template.description}</p>
              <span className="mt-1 text-xs text-muted-foreground/70">{template.tags.join(" · ")}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}