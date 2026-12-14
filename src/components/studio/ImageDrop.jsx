import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import useSignedUrl from "@/hooks/useSignedUrl";

/** Photo for inspiration or a video scene: uploaded privately, shown signed. */
export default function ImageDrop({ uri, onChange, label = "Dodaj zdjęcie lub obraz" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const preview = useSignedUrl(uri);

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      onChange(file_uri);
    } catch {
      setError("Nie udało się dodać zdjęcia.");
    } finally {
      setBusy(false);
    }
  };

  if (uri) {
    return (
      <div className="relative w-full max-w-xs overflow-hidden rounded-xl border border-border/70">
        {preview ? (
          <Image src={preview} alt="Dodane zdjęcie" fittingType="fill" className="h-40 w-full object-cover" />
        ) : (
          <div className="flex h-40 w-full items-center justify-center bg-secondary text-xs text-muted-foreground">
            Zdjęcie dodane
          </div>
        )}
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm"
          aria-label="Usuń zdjęcie"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex w-fit items-center gap-2 rounded-full border border-dashed border-border px-4 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {label}
      </button>
      <input ref={inputRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}