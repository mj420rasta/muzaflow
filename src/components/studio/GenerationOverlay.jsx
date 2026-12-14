import { Loader2 } from "lucide-react";
import Waveform from "@/components/studio/Waveform";

const STEPS = [
  { id: "writing", label: "Piszemy tekst", detail: "Słowa, struktura i tytuł" },
  { id: "composing", label: "Komponujemy muzykę i wokal", detail: "To może potrwać do minuty" },
];

export default function GenerationOverlay({ phase }) {
  if (!phase || phase === "idle") return null;
  const activeIndex = STEPS.findIndex((step) => step.id === phase);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 px-5 backdrop-blur-md">
      <div className="panel w-full max-w-md p-8">
        <Waveform className="h-10 text-primary" />
        <h2 className="display-title mt-6 text-2xl">Tworzymy Twój utwór</h2>
        <ul className="mt-6 flex flex-col gap-4">
          {STEPS.map((step, index) => {
            const done = index < activeIndex;
            const active = index === activeIndex;
            return (
              <li key={step.id} className="flex items-start gap-3">
                <span
                  className={
                    done
                      ? "mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-[11px] text-primary"
                      : active
                        ? "mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-primary/60 text-primary"
                        : "mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-border text-muted-foreground"
                  }
                >
                  {active ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : done ? "✓" : index + 1}
                </span>
                <span>
                  <span className={active ? "block text-sm text-foreground" : "block text-sm text-muted-foreground"}>
                    {step.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{step.detail}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-xs text-muted-foreground">Nie zamykaj tej karty — utwór pojawi się w projektach.</p>
      </div>
    </div>
  );
}