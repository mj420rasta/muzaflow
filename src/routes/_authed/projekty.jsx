import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AudioLines, Film, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ProjectCard from "@/components/studio/ProjectCard";
import PullToRefresh from "@/components/PullToRefresh";

export const Route = createFileRoute("/_authed/projekty")({
  head: () => ({ meta: [{ title: "Projekty — Studio Głos" }] }),
  component: ProjectsPage,
});

const GRADIENTS = [
  "linear-gradient(135deg,#2a1a12,#e9a468)",
  "linear-gradient(135deg,#0d1030,#a78bfa)",
  "linear-gradient(135deg,#0f1a1c,#5fb8a8)",
  "linear-gradient(135deg,#1a0b16,#f4a3b8)",
];

const LANGUAGE_LABEL = { pl: "Polski", en: "English" };

function ProjectsPage() {
  const { data: songs = [], isLoading: loadingSongs, refetch: refetchSongs } = useQuery({
    queryKey: ["songs"],
    queryFn: async () => {
      const page = await base44.entities.SongProject.list({ sort: "-created_date", limit: 60 });
      return page.items || [];
    },
  });

  const { data: videos = [], isLoading: loadingVideos, refetch: refetchVideos } = useQuery({
    queryKey: ["videos"],
    queryFn: async () => {
      const page = await base44.entities.VideoProject.list({ sort: "-created_date", limit: 60 });
      return page.items || [];
    },
  });

  const refresh = async () => {
    await Promise.all([refetchSongs(), refetchVideos()]);
  };

  return (
    <PullToRefresh onRefresh={refresh}>
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Biblioteka</p>
          <h1 className="display-title mt-4 text-4xl sm:text-5xl">Projekty</h1>
        </div>
        <div className="flex gap-2">
          <Link
            to="/muzyka/nowy"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> Piosenka
          </Link>
          <Link
            to="/wideo/nowy"
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-primary/60"
          >
            <Plus className="h-4 w-4" /> Teledysk
          </Link>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <AudioLines className="h-4 w-4 text-primary" /> Piosenki
        </h2>
        {loadingSongs ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-52 animate-pulse rounded-[var(--radius)] bg-secondary/40" />
            ))}
          </div>
        ) : songs.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {songs.map((song, index) => (
              <ProjectCard
                key={song.id}
                kind="song"
                id={song.id}
                title={song.title}
                status={song.status}
                gradient={GRADIENTS[index % GRADIENTS.length]}
                subtitle={`${LANGUAGE_LABEL[song.language] || song.language} · ${song.genre || "—"}${
                  song.instrumental ? " · instrumental" : ""
                }`}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            text="Nie masz jeszcze żadnego utworu. Pierwszy powstanie w kilka minut."
            to="/muzyka/nowy"
            label="Stwórz piosenkę"
          />
        )}
      </section>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Film className="h-4 w-4 text-accent" /> Teledyski
        </h2>
        {loadingVideos ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-52 animate-pulse rounded-[var(--radius)] bg-secondary/40" />
            ))}
          </div>
        ) : videos.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video, index) => (
              <ProjectCard
                key={video.id}
                kind="video"
                id={video.id}
                title={video.title}
                status={video.status}
                gradient={GRADIENTS[(index + 1) % GRADIENTS.length]}
                subtitle={`${video.aspect_ratio} · ${(video.scenes || []).length} scen`}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            text="Teledyski tworzysz ze scen opisanych słowami albo ze zdjęć."
            to="/wideo/nowy"
            label="Stwórz teledysk"
          />
        )}
      </section>
    </div>
    </PullToRefresh>
  );
}

function EmptyState({ text, to, label }) {
  return (
    <div className="mt-4 rounded-[var(--radius)] border border-dashed border-border/80 px-6 py-10 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Link
        to={to}
        className="mt-4 inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:border-primary/60"
      >
        <Plus className="h-4 w-4" /> {label}
      </Link>
    </div>
  );
}