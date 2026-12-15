const mottoLines = [
  { lead: "No Creed, But", emphasis: "Christ." },
  { lead: "No Law, But", emphasis: "Love." },
  { lead: "No Book, But The", emphasis: "Bible." },
];

export function ChurchMotto() {
  return (
    <section aria-label="Our church motto" className="church-motto professional-panel mt-8 overflow-hidden rounded-lg px-6 py-8 sm:px-10 sm:py-10">
      <div aria-hidden="true" className="church-motto__glow" />
      <p className="eyebrow relative text-center">Our guiding words</p>
      <div className="relative mt-5 grid gap-3 text-center sm:gap-2">
        {mottoLines.map((line, index) => (
          <p
            key={line.emphasis}
            className="church-motto__line font-[family-name:var(--font-heading)] text-2xl leading-tight text-[var(--color-primary)] sm:text-3xl md:text-4xl"
            style={{ animationDelay: `${index * 220}ms` }}
          >
            {line.lead} <span className="font-semibold text-[var(--color-secondary)]">{line.emphasis}</span>
          </p>
        ))}
      </div>
      <div aria-hidden="true" className="divider-glow relative mx-auto mt-7 max-w-36" />
    </section>
  );
}
