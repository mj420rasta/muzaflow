import { useState } from "react";
import { Loader2, Mic2, Trash2 } from "lucide-react";
import { cloneVoiceElevenLabs, deleteVoiceProfile, removeVoiceClone } from "@/lib/elevenlabs-fns";

export default function VoiceProfileCard({ profile, onChanged }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(!!profile.elevenlabs_consent);

  const sampleCount =
    (Array.isArray(profile.samples) ? profile.samples.filter(Boolean).length : 0) ||
    (profile.sample_uri ? 1 : 0);
  const ready = profile.status === "Ready for Production";
  const connected = !!profile.elevenlabs_voice_id;
  const cloning = busy === "clone" || profile.elevenlabs_status === "cloning";

  const run = async (kind, fn) => {
    setBusy(kind);
    setError("");
    try {
      const result = await fn();
      if (result && result.ok === false) setError(result.error || "Operacja się nie powiodła.");
      await onChanged();
    } catch {
      setError("Operacja się nie powiodła. Spróbuj ponownie.");
    } finally {
      setBusy("");
    }
  };

  const clone = () =>
    run("clone", () => cloneVoiceElevenLabs({ data: { profileId: profile.id, consent } }));
  const unlink = () => run("remove", () => removeVoiceClone({ data: { profileId: profile.id } }));
  const remove = () => run("delete", () => deleteVoiceProfile({ data: { profileId: profile.id } }));

  return (
    <article className="panel flex items-start justify-between gap-4 p-5">
      <div className="min-w-0 flex-1">
        <h3 className="inline-flex items-center gap-2 text-base font-semibold">
          <Mic2 className="h-4 w-4 text-primary" />
          {profile.name}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {profile.gender}
          {profile.tags?.length ? ` · ${profile.tags.join(", ")}` : ""}
        </p>
        {profile.description ? (
          <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground/80">
            {profile.description}
          </p>
        ) : null}
        {profile.voice_signature ? (
          <p className="mt-2 max-w-md text-xs leading-relaxed text-primary/90">
            Klon głosu: {profile.voice_signature}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-border/70 px-2.5 py-0.5 text-[11px] text-muted-foreground">
            {sampleCount}/10 próbek
          </span>
          <span
            className={
              ready
                ? "rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                : "rounded-full border border-border/70 px-2.5 py-0.5 text-[11px] text-muted-foreground"
            }
          >
            {ready ? "Ready for Production" : "Draft"}
          </span>
          {connected ? (
            <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
              ElevenLabs
            </span>
          ) : null}
          <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground/60">
            {profile.kind === "recorded" ? "z próbkami nagrania" : "z opisu"}
          </span>
        </div>
        {ready ? (
          <p className="mt-2 text-xs text-emerald-300">Możesz używać tego głosu w nowych projektach.</p>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">
            Status sprawdzimy 24 godziny po utworzeniu profilu — przy co najmniej 10 próbkach stanie się
            gotowy do produkcji.
          </p>
        )}

        <div className="mt-4 rounded-xl border border-border/70 bg-secondary/30 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm">Klon ElevenLabs</p>
              <p className="text-xs text-muted-foreground">
                {connected
                  ? "Klon gotowy — użyjemy go jako wokalu w utworach."
                  : cloning
                    ? "Klonuję głos w ElevenLabs…"
                    : "Sklonuj ten głos w ElevenLabs, żeby śpiewał nim wokal w utworach."}
              </p>
            </div>
            {connected ? (
              <button
                type="button"
                onClick={unlink}
                disabled={!!busy}
                className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive disabled:opacity-40"
              >
                {busy === "remove" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Usuń klon
              </button>
            ) : (
              <button
                type="button"
                onClick={clone}
                disabled={!!busy || !sampleCount || !consent}
                className="inline-flex items-center gap-2 rounded-full border border-primary/50 px-4 py-2 text-xs text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
              >
                {cloning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mic2 className="h-3.5 w-3.5" />}
                Sklonuj w ElevenLabs
              </button>
            )}
          </div>
          {!connected ? (
            <label className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
              />
              <span>
                Mam prawo do sklonowania tego głosu i zgadzam się na przesłanie próbek do ElevenLabs.
              </span>
            </label>
          ) : null}
          {!connected && !sampleCount ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Ten profil nie ma próbek nagrania — dodaj próbki, żeby móc go sklonować.
            </p>
          ) : null}
          {profile.elevenlabs_status === "failed" && profile.elevenlabs_error && !error ? (
            <p className="mt-2 text-xs text-destructive">{profile.elevenlabs_error}</p>
          ) : null}
          {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
        </div>
      </div>
      <button
        type="button"
        onClick={remove}
        disabled={!!busy}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-destructive disabled:opacity-40 sm:h-auto sm:w-auto"
        aria-label="Usuń głos"
      >
        {busy === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </button>
    </article>
  );
}