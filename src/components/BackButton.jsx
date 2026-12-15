import { useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

// History back, with a parent route as the fallback for a screen opened directly.
export default function BackButton({ fallback = "/", label, className }) {
  const router = useRouter();
  const navigate = useNavigate();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.history.back();
    else navigate({ to: fallback });
  };

  if (label) {
    return (
      <button
        type="button"
        onClick={goBack}
        className={cn(
          "inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground",
          className,
        )}
      >
        <ArrowLeft className="h-4 w-4" /> {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Wróć"
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground sm:h-9 sm:w-9",
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" />
    </button>
  );
}