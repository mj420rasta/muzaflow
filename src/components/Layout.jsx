import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { AudioLines, Coins, Film, FolderOpen, Mic2, Sparkles, User } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useMyPlan } from "@/hooks/useMyPlan";
import { isNativeApp } from "@/lib/nativeApp";
import BackButton from "@/components/BackButton";
import { cn } from "@/lib/utils";
import Waveform from "@/components/studio/Waveform";

const NAV = [
  { to: "/", label: "Studio", icon: Sparkles },
  { to: "/muzyka/nowy", label: "Muzyka", icon: AudioLines },
  { to: "/wideo/nowy", label: "Teledyski", icon: Film },
  { to: "/glosy", label: "Głosy", icon: Mic2 },
  { to: "/projekty", label: "Projekty", icon: FolderOpen },
  { to: "/cennik", label: "Cennik", icon: Coins, desktopOnly: true },
];

const fallbackFor = (pathname) =>
  pathname.startsWith("/piosenki/") || pathname.startsWith("/teledyski/") ? "/projekty" : "/";

export default function Layout({ children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, isAuthenticated, isLoadingAuth, logout, navigateToLogin } = useAuth();
  const { data: plan } = useMyPlan();
  const [native, setNative] = useState(false);

  useEffect(() => setNative(isNativeApp()), []);

  const isRoot = pathname === "/";
  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="app-header sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-2">
            {!isRoot ? <BackButton fallback={fallbackFor(pathname)} /> : null}
            <Link to="/" className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                <AudioLines className="h-4 w-4" />
              </span>
              <span className={cn("flex flex-col leading-none", !isRoot && "hidden sm:flex")}>
                <span className="text-[13px] font-semibold uppercase tracking-[0.28em]">Studio</span>
                <span className="display-title text-lg text-primary">Głos</span>
              </span>
            </Link>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  "rounded-full px-4 py-2 text-sm transition-colors",
                  isActive(to)
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <Link
                to="/cennik"
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
              >
                <Coins className="h-3.5 w-3.5 text-primary" />
                {plan?.planName || "Plan"}
              </Link>
            ) : null}
            {isLoadingAuth ? (
              <span className="h-8 w-24 animate-pulse rounded-full bg-secondary" />
            ) : isAuthenticated ? (
              <>
                <Link
                  to="/konto"
                  aria-label="Konto"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:text-foreground sm:hidden"
                >
                  <User className="h-4 w-4" />
                </Link>
                <Link
                  to="/konto"
                  className="hidden max-w-[140px] truncate text-sm text-muted-foreground transition-colors hover:text-foreground sm:block"
                >
                  {user?.full_name || user?.email}
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  Wyloguj
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigateToLogin()}
                className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Zaloguj się
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="pb-28 md:pb-0">
        <div key={native ? pathname : undefined} className={native ? "route-anim" : undefined}>
          {children}
        </div>
      </main>

      <footer className="border-t border-border/60 px-5 py-10 sm:px-8 md:pb-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Studio Głos — piosenki i teledyski tworzone z AI.</span>
          <Waveform className="h-6 text-primary/50" />
        </div>
      </footer>

      <nav className="app-tabbar safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur-xl md:hidden">
        <div className="flex items-stretch justify-around px-2 py-2">
          {NAV.filter((item) => !item.desktopOnly).map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-xs font-medium tracking-wide transition-colors sm:text-[10px]",
                isActive(to) ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}