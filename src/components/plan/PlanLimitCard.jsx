import { Link } from "@tanstack/react-router";
import { Coins } from "lucide-react";
import { durationLabel } from "@/lib/plan-data";
import { cn } from "@/lib/utils";

export default function PlanLimitCard({ plan, className }) {
  if (!plan) return null;

  const usage = plan.songLimit === null ? "bez limitu utworów" : `${plan.songsUsed} z ${plan.songLimit} utworów`;

  return (
    <div className={cn("panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div>
        <p className="eyebrow">Plan {plan.planName}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {plan.isAdmin
            ? "Pełny dostęp do wszystkich generatorów."
            : `Wykorzystano ${usage} · długość do ${durationLabel(plan.maxDuration)}${plan.coins ? ` · ${plan.coins} monet` : ""}.`}
        </p>
      </div>
      <Link
        to="/cennik"
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border/70 px-4 py-2 text-xs text-foreground transition-colors hover:border-primary/60"
      >
        <Coins className="h-3.5 w-3.5 text-primary" /> Cennik i monety
      </Link>
    </div>
  );
}