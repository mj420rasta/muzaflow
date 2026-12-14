import { createFileRoute } from "@tanstack/react-router";
import HeroStudio from "@/components/studio/HeroStudio";
import ModeGrid from "@/components/studio/ModeGrid";
import StudioSplit from "@/components/studio/StudioSplit";
import StepsRow from "@/components/studio/StepsRow";
import TemplateStrip from "@/components/studio/TemplateStrip";
import LanguageStrip from "@/components/studio/LanguageStrip";
import ExampleProjects from "@/components/studio/ExampleProjects";
import ReleaseBand from "@/components/studio/ReleaseBand";

export const Route = createFileRoute("/_authed/")({
  head: () => ({
    meta: [
      { title: "Studio Głos — piosenki i teledyski z AI" },
      {
        name: "description",
        content:
          "Zamień opis, tekst, zdjęcie albo nucenie w gotową piosenkę z wokalem. Potem zrób do niej teledysk — wszystko w jednym studiu.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <>
      <HeroStudio />
      <ModeGrid />
      <StudioSplit />
      <StepsRow />
      <TemplateStrip />
      <LanguageStrip />
      <ExampleProjects />
      <ReleaseBand />
    </>
  );
}