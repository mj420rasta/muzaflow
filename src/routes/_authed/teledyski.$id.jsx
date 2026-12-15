import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { checkScene, deleteProject, generateScene, updateVideoProject } from "@/lib/studio-fns";
import { VIDEO_TEMPLATES } from "@/lib/studio-data";
import SceneCard from "@/components/video/SceneCard";
import BackButton from "@/components/BackButton";
import VideoUpload from "@/components/video/VideoUpload";
import { useMyPlan } from "@/hooks/useMyPlan";

export const Route = createFileRoute("/_authed/teledyski/$id")({
  head: () => ({ meta: [{ title: "Teledysk — Studio Głos" }] }),
  component: VideoPage,
});

function VideoPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: project, isLoading, refetch } = useQuery({
    queryKey: ["video", id],
    queryFn: () => base44.entities.VideoProject.get(id),
  });
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: plan } = useMyPlan();
  const videoLocked = !!plan && !plan.canGenerateVideo;

  useEffect(() => {
    if (project) setTitle(project.title || "");
  }, [project?.id]);

  const scenes = project?.scenes || [];
  const pendingKey = scenes
    .filter((scene) => scene.status === "queued" || scene.status === "generating")
    .map((scene) => scene.id)
    .join(",");

  useEffect(() => {
    if (!pendingKey) return undefined;
    const ids = pendingKey.split(",");
    const timer = setInterval(async () => {
      for (const sceneId of ids) {
        await checkScene({ data: { id, sceneId } }).catch(() => null);
      }
      refetch();
    }, 12000);
    return () => clearInterval(timer);
  }, [pendingKey, id]);

  const template = VIDEO_TEMPLATES.find((item) => item.id === project?.template_id);

  const scenesMutation = useMutation({
    mutationFn: (nextScenes) => updateVideoProject({ data: { id, scenes: nextScenes } }),
    onMutate: async (nextScenes) => {
      await queryClient.cancelQueries({ queryKey: ["video", id] });
      const previous = queryClient.getQueryData(["video", id]);
      queryClient.setQueryData(["video", id], (old) => (old ? { ...old, scenes: nextScenes } : old));
      return { previous };
    },
    onError: (_error, _scenes, context) => {
      if (context?.previous) queryClient.setQueryData(["video", id], context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["video", id] }),
  });

  const saveScenes = (nextScenes) => scenesMutation.mutate(nextScenes);

  const addScene = () =>
    saveScenes([...scenes, { id: crypto.randomUUID(), kind: "ai", description: "", status: "draft" }]);

  const addUpload = (fileUri, name) =>
    saveScenes([
      ...scenes,
      { id: crypto.randomUUID(), kind: "upload", video_uri: fileUri, description: name, status: "ready" },
    ]);

  const removeScene = (sceneId) => saveScenes(scenes.filter((scene) => scene.id !== sceneId));

  const generate = async ({ sceneId, description, imageUri }) => {
    if (videoLocked) return;
    setBusy(true);
    try {
      await generateScene({
        data: { id, sceneId, description: description.trim(), imageUri: imageUri || undefined, basePrompt: template?.prompt },
      });
      await refetch();
    } catch {
      await refetch();
    } finally {
      setBusy(false);
    }
  };

  const rename = async () => {
    if (!project || title.trim() === project.title) return;
    await updateVideoProject({ data: { id, title: title.trim() || project.title } });
    await refetch();
  };

  const remove = async () => {
    await deleteProject({ data: { kind: "video", id } });
    navigate({ to: "/projekty" });
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-5 py-20 text-sm text-muted-foreground sm:px-8">
        <Loader2 className="h-4 w-4 animate-spin" /> Wczytuję teledysk…
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <p className="text-sm text-muted-foreground">Nie znaleziono teledysku.</p>
        <Link to="/projekty" className="mt-4 inline-block text-sm text-primary">
          Wróć do projektów
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      <BackButton label="Projekty" fallback="/projekty" />

      <section className="panel mt-6 p-6 sm:p-8">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={rename}
          className="display-title w-full bg-transparent text-3xl outline-none sm:text-4xl"
          aria-label="Tytuł teledysku"
        />
        <p className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-full border border-border/70 px-3 py-1">{template?.title || "Własny"}</span>
          <span className="rounded-full border border-border/70 px-3 py-1">{project.aspect_ratio}</span>
          <span className="rounded-full border border-border/70 px-3 py-1">{scenes.length} scen</span>
          <span className="rounded-full border border-border/70 px-3 py-1">
            {project.scene_seconds || 5} s na scenę
          </span>
        </p>

        {project.audio_url ? (
          <audio controls src={project.audio_url} className="mt-5 w-full" />
        ) : (
          <p className="mt-5 rounded-xl border border-border/70 bg-secondary/30 px-4 py-3 text-sm text-muted-foreground">
            Ten teledysk nie ma jeszcze muzyki. Możesz ją dodać, tworząc piosenkę w studiu muzyki.
          </p>
        )}
      </section>

      {videoLocked ? (
        <div className="mt-4 rounded-[var(--radius)] border border-primary/40 bg-primary/5 px-5 py-4">
          <p className="text-sm font-medium">Teledyski generujemy za monety</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Jedna moneta to jedna scena, czyli 5 sekund obrazu. Możesz już teraz rozplanować sceny i wgrać
            własne nagrania — generowanie włączysz po zakupie monet.
          </p>
          <Link
            to="/cennik"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Zobacz pakiety monet
          </Link>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="display-title text-2xl">Sceny</h2>
        <div className="flex flex-wrap items-center gap-2">
          <VideoUpload onUploaded={addUpload} />
          <button
            type="button"
            onClick={addScene}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Dodaj scenę
          </button>
        </div>
      </div>

      {scenes.length ? (
        <div className="mt-4 grid gap-4">
          {scenes.map((scene, index) => (
            <SceneCard
              key={scene.id}
              scene={scene}
              index={index}
              busy={busy}
              locked={videoLocked}
              onGenerate={generate}
              onDelete={() => removeScene(scene.id)}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-[var(--radius)] border border-dashed border-border/80 px-6 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Dodaj pierwszą scenę — opisz ją słowami albo wgraj zdjęcie, a my zrobimy z niej klip.
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-6">
        <p className="max-w-md text-xs text-muted-foreground">
          Każda scena to osobny klip {project.scene_seconds || 5}-sekundowy. Możesz je pobrać i złożyć w swoim
          edytorze, np. razem z muzyką z projektu.
        </p>
        <button
          type="button"
          onClick={remove}
          className="inline-flex items-center gap-2 rounded-full border border-border/70 px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-destructive/60 hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" /> Usuń teledysk
        </button>
      </div>
    </div>
  );
}