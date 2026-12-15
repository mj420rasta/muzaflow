import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { deleteMyAccount } from "@/lib/account-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function DeleteAccountCard() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await deleteMyAccount();
      base44.auth.logout("/login");
    } catch {
      setError("Nie udało się usunąć konta. Spróbuj ponownie.");
      setBusy(false);
    }
  };

  return (
    <section className="panel flex flex-col gap-4 p-6">
      <div>
        <h2 className="text-base font-semibold">Usunięcie konta</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Usunięcie konta jest trwałe — razem z nim znikną Twoje utwory, teledyski, własne głosy i monety.
        </p>
      </div>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2 self-start rounded-full border border-destructive/50 px-5 py-3 text-sm text-destructive transition-colors hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" /> Usuń konto
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Usunąć konto na zawsze?</AlertDialogTitle>
            <AlertDialogDescription>
              Usuniemy Twoje konto oraz wszystkie utwory, teledyski, własne głosy i monety. Zalogujesz się
              ponownie dopiero po utworzeniu nowego konta. Tej operacji nie można cofnąć.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zostaw konto</AlertDialogCancel>
            <AlertDialogAction
              onClick={remove}
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Usuń konto
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </section>
  );
}