import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Image } from "@/components/ui/image";

const HERO_IMAGE =
  "https://media.base44.com/images/public/6b1ff5640b5bdceec6685447/3c30a17631d40dcc759057a30274b9e4_generated_image.png";

export default function HeroStudio() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(80% 110% at 22% 40%, rgba(233,164,104,0.22) 0%, rgba(233,164,104,0.08) 38%, rgba(10,9,12,0) 70%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-[1fr_0.92fr] lg:gap-12">
          <div className="flex flex-col justify-between gap-10">
            <div>
              <p className="eyebrow fade-up">Studio piosenek i teledysków</p>
              <h1 className="display-title fade-up mt-5 text-[clamp(2.6rem,8.6vw,5.4rem)] text-foreground">
                Zamień słowa
                <br />
                w <em className="copper-text not-italic">piosenkę</em>.
              </h1>
            </div>

            <div className="flex max-w-md flex-col items-start gap-6">
              <p className="text-[15px] leading-relaxed text-muted-foreground sm:text-base">
                Opisz pomysł, wklej tekst, dodaj zdjęcie albo po prostu zanuć melodię. Studio Głos
                napisze słowa, skomponuje muzykę i zaśpiewa wybranym głosem — po polsku, angielsku i
                w jedenastu innych językach. Na koniec zrobisz do tego teledysk.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/muzyka/nowy"
                  className="group inline-flex items-center gap-3 rounded-full border border-foreground/45 px-7 py-3.5 text-[12px] font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground hover:bg-foreground/10"
                >
                  Zacznij tworzyć
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/wideo/nowy"
                  className="inline-flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  albo zrób teledysk
                </Link>
              </div>
              <p className="text-xs text-muted-foreground/80">
                Nie musisz znać się na muzyce — poprowadzimy Cię krok po kroku.
              </p>
            </div>
          </div>

          <figure className="relative overflow-hidden rounded-[1.4rem] border border-border/60 bg-secondary">
            <Image
              src={HERO_IMAGE}
              alt="Wokalista nagrywający w ciemnym studiu w ciepłym świetle"
              fittingType="fill"
              className="h-full min-h-[320px] w-full object-cover sm:min-h-[420px]"
            />
            <figcaption className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/45 px-4 py-3 backdrop-blur-md">
              <span className="text-xs uppercase tracking-[0.18em] text-white/70">Nowy utwór</span>
              <span className="text-xs text-white/90">Polski · Pop · wokal</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}