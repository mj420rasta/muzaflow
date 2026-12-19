import { DURATIONS, GENRES, LANGUAGES, MOODS, THEMES, VOICES } from "@/lib/studio-data";
import Chip from "@/components/studio/Chip";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const VOICE_NOTES = {
  river: "calm neutral lead vocal",
  honey: "warm soft lead vocal",
  sunny: "bright upbeat lead vocal",
  storm: "powerful deep lead vocal",
  spark: "energetic fast lead vocal",
};

export const voiceNoteFor = (voiceId, profiles) => {
  if (VOICE_NOTES[voiceId]) return VOICE_NOTES[voiceId];
  const profile = profiles.find((item) => item.id === voiceId);
  if (!profile) return "";
  if (profile.voice_signature) return profile.voice_signature.slice(0, 400);
  return [profile.gender, profile.description, (profile.tags || []).join(", ")]
    .filter(Boolean)
    .join(", ")
    .slice(0, 280);
};

export default function SongOptions({ form, set, profiles = [], maxDuration = 180 }) {
  const selectedProfile = profiles.find((item) => item.id === form.voiceId);
  return (
    <section className="panel flex flex-col gap-7 p-6 sm:p-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="display-title text-2xl">Brzmienie</h2>
        <span className="text-xs text-muted-foreground">Wszystko zmienisz później</span>
      </div>

      <div>
        <p className="eyebrow">Język tekstu i wokalu</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LANGUAGES.map((language) => (
            <Chip
              key={language.code}
              active={form.language === language.code}
              onClick={() => set({ language: language.code })}
            >
              <span className="mr-1">{language.flag}</span>
              {language.label}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-4">
          <p className="eyebrow">Gatunek</p>
          <span className="text-xs text-muted-foreground">{GENRES.length} gatunków</span>
        </div>
        <div className="mt-3 flex max-h-64 flex-wrap gap-2 overflow-y-auto pr-1">
          {GENRES.map((genre) => (
            <Chip key={genre} active={form.genre === genre} onClick={() => set({ genre })}>
              {genre}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="eyebrow">Nastrój</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {MOODS.map((mood) => (
            <Chip key={mood} active={form.mood === mood} onClick={() => set({ mood })}>
              {mood}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="eyebrow">Motyw</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {THEMES.map((theme) => (
            <Chip
              key={theme}
              active={form.theme === theme}
              onClick={() => set({ theme: form.theme === theme ? "" : theme })}
            >
              {theme}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="eyebrow">Własny prompt</p>
        <textarea
          value={form.customPrompt || ""}
          onChange={(event) => set({ customPrompt: event.target.value })}
          rows={3}
          maxLength={600}
          placeholder="np. ciepłe analogowe syntezatory, mocny bas, żeński wokal z pogłosem, 100 BPM"
          className="mt-3 w-full resize-none rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Opisz brzmienie po swojemu — dopiszemy to do stylu utworu.
        </p>
      </div>

      <div>
        <p className="eyebrow">Długość</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DURATIONS.map((duration) => {
            const locked = duration.value > maxDuration;
            return (
              <button
                key={duration.value}
                type="button"
                disabled={locked}
                onClick={() => set({ durationSeconds: duration.value })}
                className={
                  locked
                    ? "rounded-xl border border-border/40 px-3 py-2.5 text-left opacity-50"
                    : form.durationSeconds === duration.value
                      ? "rounded-xl border border-primary/60 bg-primary/10 px-3 py-2.5 text-left"
                      : "rounded-xl border border-border/70 px-3 py-2.5 text-left text-muted-foreground hover:border-foreground/30"
                }
              >
                <span className="block text-sm font-medium text-foreground">{duration.label}</span>
                <span className="text-[11px] text-muted-foreground">
                  {locked ? "W planach płatnych" : duration.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-secondary/30 p-4">
        <label className="flex items-center justify-between gap-4">
          <span className="text-sm">
            Tylko instrumental
            <span className="block text-xs text-muted-foreground">Bez wokalu i bez tekstu</span>
          </span>
          <input
            type="checkbox"
            checked={form.instrumental}
            onChange={(event) => set({ instrumental: event.target.checked })}
            className="h-5 w-5 accent-[hsl(var(--primary))]"
          />
        </label>

        {!form.instrumental ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm">Głos wokalisty</span>
            <Select value={form.voiceId} onValueChange={(value) => set({ voiceId: value })}>
              <SelectTrigger
                aria-label="Głos wokalisty"
                className="h-auto w-full rounded-xl border-border bg-background px-4 py-3 text-sm focus:border-primary/60 focus:ring-0"
              >
                <SelectValue placeholder="Wybierz głos" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectGroup>
                  <SelectLabel className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                    Wbudowane
                  </SelectLabel>
                  {VOICES.map((voice) => (
                    <SelectItem key={voice.id} value={voice.id}>
                      {voice.name} — {voice.character}
                    </SelectItem>
                  ))}
                </SelectGroup>
                {profiles.length ? (
                  <SelectGroup>
                    <SelectLabel className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      Twoje głosy
                    </SelectLabel>
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.name}
                        {profile.elevenlabs_voice_id ? " · ElevenLabs" : ""}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ) : null}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">
              {selectedProfile?.elevenlabs_voice_id
                ? "Ten głos ma klon ElevenLabs — po skomponowaniu utworu wygenerujemy z tekstu osobną ścieżkę wokalną."
                : "Własne głosy dodasz w zakładce Głosy."}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}