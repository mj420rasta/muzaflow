const STEPS = [
  {
    n: "01",
    title: "Wybierz punkt startu",
    copy: "Opis, własny tekst, zdjęcie albo nucenie. Wystarczy jedno zdanie — resztę podpowiemy.",
  },
  {
    n: "02",
    title: "Posłuchaj i popraw",
    copy: "Zmienisz tekst, gatunek, długość i głos. Każda wersja zostaje w projekcie.",
  },
  {
    n: "03",
    title: "Pobierz lub zrób teledysk",
    copy: "Gotowy plik audio możesz wydać, a do utworu dorobić klip ze scen i zdjęć.",
  },
];

export default function StepsRow() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <p className="eyebrow">Jak to działa</p>
      <div className="mt-6 grid gap-6 border-t border-border/60 pt-6 sm:grid-cols-3 sm:gap-10">
        {STEPS.map((step) => (
          <div key={step.n} className="flex flex-col gap-3">
            <span className="display-title text-2xl text-primary/80">{step.n}</span>
            <h3 className="text-base font-semibold">{step.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{step.copy}</p>
          </div>
        ))}
      </div>
    </section>
  );
}