import { useState } from "react";
import { AudioLines, Loader2, Plus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cloneVoice } from "@/lib/studio-fns";
import { cloneVoiceElevenLabs } from "@/lib/elevenlabs-fns";
import AudioCapture from "@/components/studio/AudioCapture";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const GENDERS = ["neutralny", "żeński", "męski"];
const SAMPLES_NEEDED = 10;
const MAX_SAMPLES = 20;

export default function VoiceForm({ onCreated }) {
  const [form, setForm] = useState({ name: "", gender: "neutralny", tags: "", description: "" });
  const [samples, setSamples] = useState([]);
  const [signature, setSignature] = useState("");
  const [cloning, setCloning] = useState(false);
  const [cloneError, setCloneError] = useState("");
  const [elevenLabsConsent, setElevenLabsConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const addSample = (uri) => {
    if (!uri) return;
    setSamples((prev) => (prev.length >= MAX_SAMPLES ? prev : [...prev, uri]));
  };

  const removeSample = (index) => setSamples((prev) => prev.filter((_, i) => i !== index));

  const clone = async () => {
    if (!samples.length || cloning) return "";
    setCloning(true);
    setCloneError("");
    try {
      const result = await cloneVoice({ data: { samples: samples.slice(0, 3) } });
      setSignature(result.signature);
      return result.signature;
    } catch {
      setCloneError("Nie udało się przeanalizować próbek. Spróbuj ponownie.");
      return "";
    } finally {
      setCloning(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (form.name.trim().length < 2) return;
    setBusy(true);
    setError("");
    try {
      let finalSignature = signature.trim();
      if (samples.length && !finalSignature) finalSignature = await clone();
      const created = await base44.entities.VoiceProfile.create({
        name: form.name.trim(),
        kind: samples.length ? "recorded" : "custom",
        gender: form.gender,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
          .slice(0, 8),
        description: form.description.trim(),
        sample_uri: samples[0] || "",
        samples,
        voice_signature: finalSignature,
        status: "Draft",
        elevenlabs_consent: samples.length ? elevenLabsConsent : false,
      });
      if (samples.length && elevenLabsConsent) {
        await cloneVoiceElevenLabs({ data: { profileId: created.id, consent: true } }).catch(() => null);
      }
      setForm({ name: "", gender: "neutralny", tags: "", description: "" });
      setSamples([]);
      setSignature("");
      setCloneError("");
      setElevenLabsConsent(false);
      onCreated();
    } catch {
      setError("Nie udało się zapisać głosu. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="panel flex flex-col gap-4 p-6">
      <div>
        <h2 className="display-title text-2xl">Stwórz własny głos</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Opisz barwę swojego głosu — na tej podstawie powstanie wokal w Twoich utworach. Możesz też
          dodać próbki nagrania. Po 24 godzinach od utworzenia sprawdzimy profil: przy co najmniej 10
          próbkach stanie się gotowy do produkcji.
        </p>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm">Nazwa głosu</span>
        <input
          value={form.name}
          onChange={(event) => set({ name: event.target.value })}
          placeholder="np. Mój głos — ciepły baryton"
          className="w-full rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <span className="text-sm">Barwa</span>
          <Select value={form.gender} onValueChange={(value) => set({ gender: value })}>
            <SelectTrigger
              aria-label="Barwa głosu"
              className="h-auto w-full rounded-xl border-border bg-background px-4 py-3 text-sm focus:border-primary/60 focus:ring-0"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GENDERS.map((gender) => (
                <SelectItem key={gender} value={gender}>
                  {gender}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-sm">Cechy (po przecinku)</span>
          <input
            value={form.tags}
            onChange={(event) => set({ tags: event.target.value })}
            placeholder="ciepły, chrypka, spokojny"
            className="w-full rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
          />
        </label>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm">Opis głosu</span>
        <textarea
          value={form.description}
          onChange={(event) => set({ description: event.target.value })}
          rows={3}
          placeholder="np. niski, lekko zachrypnięty głos, spokojna dykcja, dużo powietrza w refrenie"
          className="w-full resize-none rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
        />
      </label>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm">Próbki głosu (opcjonalnie)</span>
          <span className="text-xs text-muted-foreground">
            {samples.length}/{SAMPLES_NEEDED} próbek
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Nagraj lub wgraj kolejne próbki — dodasz je tyle razy, ile chcesz (do {MAX_SAMPLES}).
        </p>
        <div className="mt-2">
          <AudioCapture
            uri=""
            onChange={(uri) => {
              if (samples.length >= MAX_SAMPLES) return;
              addSample(uri);
            }}
          />
        </div>

        {samples.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {samples.map((sample, index) => (
              <li
                key={`${sample}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-secondary/50 px-4 py-2.5"
              >
                <span className="text-sm text-muted-foreground">Próbka {index + 1}</span>
                <button
                  type="button"
                  onClick={() => removeSample(index)}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" /> Usuń
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-4 rounded-xl border border-border/70 bg-secondary/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm">Klon głosu z próbek</p>
              <p className="text-xs text-muted-foreground">
                Analizujemy Twoje nagrania i tworzymy odcisk głosu, którym śpiewa wokal.
              </p>
            </div>
            <button
              type="button"
              onClick={clone}
              disabled={!samples.length || cloning}
              className="inline-flex items-center gap-2 rounded-full border border-primary/50 px-4 py-2 text-sm text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
            >
              {cloning ? <Loader2 className="h-4 w-4 animate-spin" /> : <AudioLines className="h-4 w-4" />}
              Sklonuj głos
            </button>
          </div>
          {signature ? (
            <label className="mt-3 flex flex-col gap-2">
              <span className="text-xs text-muted-foreground">Odcisk głosu (możesz poprawić)</span>
              <textarea
                value={signature}
                onChange={(event) => setSignature(event.target.value)}
                rows={3}
                maxLength={400}
                className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary/60"
              />
            </label>
          ) : null}
          {cloneError ? <p className="mt-2 text-xs text-destructive">{cloneError}</p> : null}
        </div>

        <div className="mt-3 rounded-xl border border-border/70 bg-secondary/30 p-4">
          <p className="text-sm">Klon ElevenLabs</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {samples.length
              ? "Po zapisaniu profilu wyślemy próbki do ElevenLabs i utworzymy klon głosu do wokalu w utworach."
              : "Dodaj co najmniej jedną próbkę, żeby móc sklonować głos w ElevenLabs."}
          </p>
          <label className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={elevenLabsConsent}
              onChange={(event) => setElevenLabsConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
            />
            <span>Mam prawo do sklonowania tego głosu i zgadzam się na przesłanie próbek do ElevenLabs.</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={busy || form.name.trim().length < 2}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Zapisz głos
      </button>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </form>
  );
}