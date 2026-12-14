import { useState } from "react";
import { Loader2, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import ImageDrop from "@/components/studio/ImageDrop";
import useSignedUrl from "@/hooks/useSignedUrl";

const STATUS = {
  draft: "Gotowa do wygenerowania",
  queued: "W kolejce",
  generating: "Generujemy scenę…",
  ready: "Gotowa",
  failed: "Nie udało się",
};

export default function SceneCard({ scene, index, onGenerate, onDelete, busy, locked = false }) {
  const [description, setDescription] = useState(scene.description || "");
  const [imageUri, setImageUri] = useState(scene.image_uri || "");
  const uploaded = useSignedUrl(scene.video_uri);
  const videoSrc = scene.video_url || uploaded;
  const working = scene.status === "queued" || scene.status === "generating";

  return (
    <article className="panel flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border/80 text-[11px] text-muted-foreground">
            {index + 1}
          </span>
          <span className="text-sm font-medium">
            {scene.kind === "upload" ? "Twoje nagranie" : "Scena"}
          </span>
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
            {STATUS[scene.status] || scene.status}
          </span>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="text-muted-foreground transition-colors hover:text-destructive"
          aria-label="Usuń scenę"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {videoSrc ? (
        <video controls src={videoSrc} className="w-full rounded-xl border border-border/70 bg-black" />
      ) : null}

      {scene.kind === "upload" ? null : (
        <>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            placeholder="Opisz scenę: co widać, gdzie, jakie światło i ruch kamery"
            className="w-full resize-none rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/60 focus:border-primary/60"
          />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <ImageDrop uri={imageUri} onChange={setImageUri} label="Dodaj zdjęcie sceny" />
            <button
              type="button"
              onClick={() => onGenerate({ sceneId: scene.id, description, imageUri })}
              disabled={working || busy || locked || description.trim().length < 3}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {working ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : scene.video_url ? (
                <RefreshCw className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {locked ? "Wymaga monet" : scene.video_url ? "Wygeneruj ponownie" : "Wygeneruj scenę"}
            </button>
          </div>
        </>
      )}

      {working ? (
        <p className="text-xs text-muted-foreground">
          Scena powstaje w tle — zwykle 1–3 minuty. Możesz dodać kolejne sceny.
        </p>
      ) : null}
      {scene.error ? <p className="text-xs text-destructive">{scene.error}</p> : null}
    </article>
  );
}