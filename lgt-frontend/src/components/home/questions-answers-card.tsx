import { SmartLink } from "@/components/home/smart-link";
import { sourceArchive } from "@/features/ministry/archive-data";

const featuredQuestions = sourceArchive
  .filter((entry) => entry.appPath.startsWith("/questions/") && entry.appPath !== "/questions/questions-answers")
  .slice(0, 4);

export function QuestionsAnswersCard() {
  return (
    <section aria-labelledby="questions-card-title" className="professional-panel mt-8 overflow-hidden rounded-lg">
      <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div>
          <p className="eyebrow">Explore the Bible</p>
          <h2 id="questions-card-title" className="mt-3 font-[family-name:var(--font-heading)] text-3xl leading-tight text-[var(--color-primary)] sm:text-4xl">
            Questions &amp; Answers
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-[var(--color-muted)]">
            Read detailed answers from the ministry archive on salvation, the Holy Ghost, the Book of Life, and the Body of Christ.
          </p>
          <SmartLink href="/questions" className="button-primary mt-6 inline-flex items-center px-5 py-3">
            Browse all Bible questions <span className="ml-2" aria-hidden="true">→</span>
          </SmartLink>
        </div>
        <ul aria-label="Featured Bible questions" className="grid gap-3 sm:grid-cols-2">
          {featuredQuestions.map((entry) => (
            <li key={entry.appPath}>
              <SmartLink href={entry.appPath} className="group flex h-full min-h-20 items-center justify-between gap-3 rounded-lg border border-[rgba(54,85,143,0.12)] bg-[var(--color-surface-soft)] px-4 py-3 text-sm font-semibold leading-6 text-[var(--color-primary)] transition hover:border-[rgba(118,84,165,0.3)] hover:bg-[var(--color-surface-strong)]">
                <span>{entry.title}</span>
                <span aria-hidden="true" className="shrink-0 text-[var(--color-secondary)] transition-transform group-hover:translate-x-1">↗</span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
