import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";

const POINTS = [
  "Pełna długość utworu — do 3 minut",
  "Wokal lub czysty instrumental",
  "Pobieranie pliku audio do wydania",
  "Teledysk w 16:9 lub 9:16 do social mediów",
];

export default function ReleaseBand() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
      <div className="relative overflow-hidden rounded-[calc(var(--radius)+0.6rem)] border border-primary/25 bg-gradient-to-br from-primary/15 via-card/60 to-accent/10 p-8 sm:p-12">
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">Do wydania</p>
            <h2 className="display-title mt-4 text-3xl sm:text-[2.75rem]">
              Utwory, które możesz pokazać światu
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                  <Check className="mt-0.5 h-4 w-4 flex-none text-primary" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <Link
            to="/muzyka/nowy"
            className="inline-flex w-fit items-center gap-3 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Stwórz pierwszy utwór
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}