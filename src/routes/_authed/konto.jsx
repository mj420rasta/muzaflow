import { createFileRoute, Link } from "@tanstack/react-router";
import { Coins, Mail } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useMyPlan } from "@/hooks/useMyPlan";
import DeleteAccountCard from "@/components/account/DeleteAccountCard";

export const Route = createFileRoute("/_authed/konto")({
  head: () => ({ meta: [{ title: "Konto — Studio Głos" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user } = useAuth();
  const { data: plan } = useMyPlan();

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="eyebrow">Konto</p>
      <h1 className="display-title mt-4 text-4xl sm:text-5xl">Twoje konto</h1>

      <section className="panel mt-8 flex flex-col gap-4 p-6">
        <p className="flex items-center gap-3 text-sm">
          <Mail className="h-4 w-4 text-primary" />
          <span className="selectable">{user?.email || "—"}</span>
        </p>
        <p className="flex items-center gap-3 text-sm">
          <Coins className="h-4 w-4 text-primary" />
          {plan?.planName || "Darmowy"}
          {plan?.isAdmin ? "" : ` · ${plan?.coins ?? 0} monet`}
        </p>
        <Link
          to="/cennik"
          className="inline-flex items-center gap-2 self-start rounded-full border border-border/70 px-4 py-2.5 text-sm text-foreground transition-colors hover:border-primary/60"
        >
          Plany i monety
        </Link>
      </section>

      <div className="mt-4">
        <DeleteAccountCard />
      </div>
    </div>
  );
}