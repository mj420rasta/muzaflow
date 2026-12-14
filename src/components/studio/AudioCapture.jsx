import { useRef, useState } from "react";
import { Loader2, Mic, Square, Upload, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

/** Record with the microphone or pick an audio file; uploads it privately. */
export default function AudioCapture({ uri, onChange }) {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const fileRef = useRef(null);

  const upload = async (blob, filename) => {
    setBusy(true);
    setError("");
    try {
      const file = new File([blob], filename, { type: blob.type || "audio/webm" });
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      onChange(file_uri);
    } catch {
      setError("Nie udało się dodać nagrania. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        upload(blob, "nagranie.webm");
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch {
      setError("Brak dostępu do mikrofonu — możesz wgrać plik audio.");
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await upload(file, file.name);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {recording ? (
          <button
            type="button"
            onClick={stop}
            className="inline-flex items-center gap-2 rounded-full bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground"
          >
            <Square className="h-3.5 w-3.5" />
            Zakończ nagranie
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-primary/60 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
            Nagraj
          </button>
        )}

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          Wgraj plik audio
        </button>
        <input ref={fileRef} type="file" accept="audio/*" onChange={onFile} className="hidden" />
      </div>

      {recording ? <p className="text-xs text-primary">Nagrywam… zanuć melodię lub zaśpiewaj fragment.</p> : null}
      {uri ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-secondary/50 px-4 py-2.5">
          <span className="text-sm text-muted-foreground">Nagranie dodane</span>
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" /> Usuń
          </button>
        </div>
      ) : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}