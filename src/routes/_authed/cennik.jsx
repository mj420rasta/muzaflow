import { createFileRoute } from "@tanstack/react-router";
import { Check, Coins, Lock } from "lucide-react";
import { COIN_PACKS, SUBSCRIPTIONS } from "@/lib/plan-data";
import { useMyPlan } from "@/hooks/useMyPlan";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/cennik")({
  head: () => ({ meta: [{ title: "Cennik — Studio Głos" }] }),
  component: PricingPage,
});

function PricingPage() {
  const { data: plan } = useMyPlan();

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="eyebrow">Cennik</p>
      <h1 className="display-title mt-4 text-4xl sm:text-5xl">Twórz bez limitu</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Darmowe konto pozwala na jeden utwór. Subskrypcja daje kolejne utwory i dłuższe kompozycje,
        a monety służą do generowania teledysków — jedna moneta to jedna scena, czyli 5 sekund obrazu.
      </p>

      {plan ? (
        <p className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-border/70 px-4 py-2 text-xs text-muted-foreground">
          <Coins className="h-3.5 w-3.5 text-primary" />
          Twój plan: {plan.planName}
          {plan.songLimit === null ? " · bez limitu utworów" : ` · ${plan.songsUsed} z ${plan.songLimit} utworów`}
          {plan.coins ? ` · ${plan.coins} monet` : ""}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {SUBSCRIPTIONS.map((tier) => {
          const current = plan?.planId === tier.id;
          return (
            <section
              key={tier.id}
              className={cn(
                "panel flex flex-col p-6",
                tier.id === "pro" ? "border-primary/50 ring-1 ring-primary/25" : "",
              )}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="display-title text-2xl">{tier.name}</h2>
                {tier.id === "pro" ? (
                  <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary">
                    Najczęściej
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{tier.tagline}</p>

              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-3xl font-semibold">{tier.price} zł</span>
                <span className="text-xs text-muted-foreground">{tier.cadence}</span>
              </p>

              <ul className="mt-5 flex flex-1 flex-col gap-2 text-sm text-muted-foreground">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                type="button"
                disabled
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-border/70 px-5 py-2.5 text-sm text-muted-foreground"
              >
                <Lock className="h-3.5 w-3.5" />
                {current ? "Twój plan" : "Wkrótce"}
              </button>
            </section>
          );
        })}
      </div>

      <section className="mt-12">
        <h2 className="display-title text-2xl">Monety na teledyski</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Teledyski generujemy wyłącznie za monety, bo to najdroższa część studia. Monety nie
          przepadają — zużywasz je tylko na sceny, które faktycznie powstają.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {COIN_PACKS.map((pack) => (
            <div key={pack.id} className="panel flex flex-col p-5">
              <p className="flex items-center gap-2 text-sm font-medium">
                <Coins className="h-4 w-4 text-primary" /> {pack.coins} monet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{pack.coins} scen · {pack.coins * 5} s obrazu</p>
              <p className="mt-4 text-lg font-semibold">{pack.price} zł</p>
              <button
                type="button"
                disabled
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full border border-border/70 px-4 py-2 text-xs text-muted-foreground"
              >
                <Lock className="h-3 w-3" /> Wkrótce
              </button>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-10 rounded-xl border border-border/70 bg-secondary/30 px-5 py-4 text-xs leading-relaxed text-muted-foreground">
        Płatności uruchomimy wkrótce. Do tego czasu korzystasz z darmowego planu: jeden utwór z tekstem
        i wokalem, do minuty, bez generowania teledysków.
      </p>
    </div>
  );
}