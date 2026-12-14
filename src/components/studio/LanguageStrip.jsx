import { LANGUAGES } from "@/lib/studio-data";

export default function LanguageStrip() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="panel flex flex-col gap-5 p-6 sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-lg font-semibold">Języki, w których zaśpiewamy</h2>
          <p className="text-sm text-muted-foreground">
            Polski i angielski są domyślne — reszta jednym kliknięciem.
          </p>
        </div>
        <ul className="flex flex-wrap gap-2">
          {LANGUAGES.map((language) => (
            <li
              key={language.code}
              className={
                language.primary
                  ? "rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1.5 text-sm text-foreground"
                  : "rounded-full border border-border/70 px-3.5 py-1.5 text-sm text-muted-foreground"
              }
            >
              <span className="mr-1.5">{language.flag}</span>
              {language.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}