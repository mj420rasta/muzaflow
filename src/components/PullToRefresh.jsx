import { useEffect, useRef, useState } from "react";
import { ArrowDown, Loader2 } from "lucide-react";
import { isNativeApp } from "@/lib/nativeApp";

const THRESHOLD = 60;

// Pull-to-refresh for the store app only: the mobile website keeps the browser's
// own gesture. The indicator sits below the sticky header, above the bottom bar.
export default function PullToRefresh({ onRefresh, children }) {
  const [native, setNative] = useState(false);
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const pullRef = useRef(0);
  const startY = useRef(null);

  useEffect(() => setNative(isNativeApp()), []);

  useEffect(() => {
    if (!native) return undefined;

    const setDistance = (value) => {
      pullRef.current = value;
      setPull(value);
    };

    const onStart = (event) => {
      if (busy || window.scrollY > 0) return;
      startY.current = event.touches[0].clientY;
    };

    const onMove = (event) => {
      if (startY.current === null) return;
      const distance = event.touches[0].clientY - startY.current;
      setDistance(distance > 0 ? Math.min(distance * 0.5, 80) : 0);
    };

    const onEnd = async () => {
      const distance = pullRef.current;
      startY.current = null;
      setDistance(0);
      if (busy || distance < THRESHOLD) return;
      setBusy(true);
      try {
        await onRefresh?.();
      } finally {
        setBusy(false);
      }
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [native, busy, onRefresh]);

  return (
    <>
      {native && (pull > 0 || busy) ? (
        <div className="fixed left-1/2 top-[76px] z-30 -translate-x-1/2 rounded-full border border-border/70 bg-card/95 px-4 py-2 text-xs text-muted-foreground shadow-lg">
          {busy ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Odświeżam…
            </span>
          ) : (
            <span className="inline-flex items-center gap-2" style={{ opacity: Math.min(1, pull / THRESHOLD) }}>
              <ArrowDown className="h-3.5 w-3.5" /> Pociągnij, aby odświeżyć
            </span>
          )}
        </div>
      ) : null}
      <div className="ptr-shell">{children}</div>
    </>
  );
}