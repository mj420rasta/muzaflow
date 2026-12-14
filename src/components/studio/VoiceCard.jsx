import { Loader2, Play, Square } from "lucide-react";
import { VOICES } from "@/lib/studio-data";

export default function VoiceCard({ voice, previewUrl, loading, onPreview, onStop }) {
  const playing = !!previewUrl;

  return (
    <article className="panel flex items-center justify-between gap-4 p-5">
      <div>
        <h3 className="text-base font-semibold">{voice.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{voice.character}</p>
        <p className="mt-1 text-xs text-muted-foreground/70">Zakres: {voice.range}</p>
      </div>
      {playing ? (
        <div className="flex items-center gap-2">
          <audio src={previewUrl} autoPlay className="hidden" />
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground"
          >
            <Square className="h-3.5 w-3.5" /> Stop
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onPreview(voice.id)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-primary/60 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
          Posłuchaj
        </button>
      )}
    </article>
  );
}

export { VOICES };