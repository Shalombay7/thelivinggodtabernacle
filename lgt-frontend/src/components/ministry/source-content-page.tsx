import { getSourceArchiveEntry, type SourceArchiveEntry } from "@/features/ministry/archive-data";
import { ministryNavigation } from "@/features/ministry/content";
import { AudioArchive } from "@/components/ministry/audio-archive";
import { SmartLink } from "@/components/home/smart-link";
import { UploadedPlaylistMedia } from "@/components/ministry/public-playlists";
import { SiteThemeToggle } from "@/components/home/site-theme";
import { ArticleReadAloud } from "@/components/ministry/article-read-aloud";

function keepLegacyMessageLocal(entry: SourceArchiveEntry) {
  let content = entry.content;
  if (entry.appPath === "/message") {
    content = content.replace(
      /<h6\b[^>]*>\s*<b>\s*&nbsp;?MALACHI\s+4:5\s*[-–]\s*6\??\s*<\/b>\s*<\/h6>\s*<p>\s*<\/p>\s*<p\b[^>]*>[\s\S]*?<\/p>\s*<h6\b[^>]*>[\s\S]*?<\/h6>/i,
      "",
    );
    content = content.replace(
    /<h5>\s*<img\b[^>]*src=["']https?:\/\/thelivinggodtabernacle\.org\/wp-content\/uploads\/[^"']+["'][^>]*>\s*<\/h5>/gi,
    "",
    );
  }

  const openingHeading = content.match(/<h([1-6])\b[^>]*>[\s\S]*?<\/h\1>/i);
  if (openingHeading && normalizeTitle(openingHeading[0]) === normalizeTitle(entry.title)) {
    content = content.replace(openingHeading[0], "");
  }
  return content;
}

function normalizeTitle(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();
}

export function SourceContentPage({ entry }: { entry: SourceArchiveEntry }) {
  const content = keepLegacyMessageLocal(entry);
  const isMalachiPage = entry.appPath === "/message";
  const parts = entry.appPath.split("/").filter(Boolean).slice(0, -1);
  let parentHref = "/resources";
  while (parts.length) {
    const candidate = `/${parts.join("/")}`;
    if (getSourceArchiveEntry(candidate)) {
      parentHref = candidate;
      break;
    }
    parts.pop();
  }
  if (entry.appPath.startsWith("/questions/") || entry.appPath.startsWith("/posts/")) parentHref = "/questions";

  return (
    <main id="main-content" className="min-h-screen bg-[var(--color-surface)] text-[var(--color-ink)]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-5 sm:px-8 lg:px-10">
        <header className="professional-panel mb-6 px-4 py-3 sm:px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <SmartLink href="/" className="flex items-center gap-3">
              <span className="brand-mark" aria-hidden="true">TLG</span>
              <span>
                <span className="block text-sm font-semibold uppercase tracking-[0.16em] text-[var(--color-accent)]">The Living God Tabernacle</span>
                <span className="block text-sm text-[var(--color-muted)]">Scripture, worship, and ministry resources</span>
              </span>
            </SmartLink>
            <nav aria-label="Primary" className="flex flex-wrap gap-1 text-sm font-medium text-[var(--color-muted)]">
              {ministryNavigation.map((item) => <SmartLink key={item.href} href={item.href} className="nav-link">{item.label}</SmartLink>)}
              <SiteThemeToggle />
            </nav>
          </div>
        </header>

        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[var(--color-muted-soft)]">
          <SmartLink href={parentHref} className="interactive-link">Back to {parentHref === "/resources" ? "resources" : parentHref.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ")}</SmartLink>
        </nav>

        {isMalachiPage && <ArticleReadAloud html={content} />}

        <article className="professional-panel overflow-hidden">
          <header className="border-b border-[rgba(54,85,143,0.1)] px-6 py-8 sm:px-9 sm:py-10">
            {isMalachiPage ? <>
              <p className="eyebrow">Our foundation scripture</p>
              <h1 className="mt-2 font-[family-name:var(--font-heading)] text-3xl font-bold leading-tight text-[var(--color-primary)] sm:text-4xl">Malachi 4:5–6</h1>
              <blockquote className="mt-5 max-w-4xl border-l-4 border-[var(--color-accent)] pl-5 font-[family-name:var(--font-heading)] text-xl leading-relaxed text-[var(--color-ink)] sm:text-2xl">
                “Behold, I will send you Elijah the prophet before the coming of the great and dreadful day of the LORD: And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers, lest I come and smite the earth with a curse.”
              </blockquote>
              <p className="mt-3 text-sm font-medium text-[var(--color-muted)]">Malachi 4:5–6 · King James Version</p>
              <p className="mt-5 max-w-3xl text-base leading-7 text-[var(--color-muted)]">This is the scripture at the heart of our message. Take a moment to read it and reflect on God’s promise to turn hearts.</p>
              <a href="#full-teaching" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">Read the full teaching <span aria-hidden="true" className="ml-2">↓</span></a>
            </> : <>
              <p className="eyebrow">{entry.type === "post" ? "Ministry article" : "Ministry archive"}</p>
              <h1 className="mt-3 max-w-5xl font-[family-name:var(--font-heading)] text-4xl leading-tight text-[var(--color-primary)] sm:text-5xl">{entry.title}</h1>
              {entry.date && <p className="mt-3 text-sm text-[var(--color-muted-soft)]">{new Date(entry.date).toLocaleDateString("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</p>}
            </>}
          </header>
          {entry.appPath === "/sermons/audio-sermon-2025" ? <div className="border-b border-[rgba(54,85,143,0.1)] px-6 py-6 sm:px-9"><UploadedPlaylistMedia slug="audio-sermon-2025" fallbackTracks={entry.audioTracks ?? []} /></div> : entry.audioTracks?.length ? <div className="border-b border-[rgba(54,85,143,0.1)] px-6 py-6 sm:px-9"><AudioArchive tracks={entry.audioTracks} /></div> : null}
          {isMalachiPage ? <>
            <section className="border-b border-[rgba(54,85,143,0.1)] px-6 py-7 sm:px-9 sm:py-9">
              <p className="eyebrow">A simple reading guide</p>
              <h2 className="mt-2 font-[family-name:var(--font-heading)] text-3xl text-[var(--color-primary)]">A promise of restoration</h2>
              <p className="mt-4 max-w-4xl text-base leading-7 text-[var(--color-muted)]">Malachi closes the Old Testament with a promise about a messenger and the turning of hearts across generations. Read the two verses slowly, then explore the Bible passages and full teaching below.</p>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <article className="section-card-soft rounded-xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-accent)]">Verse 5 · The promise</p>
                  <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">“Behold, I will send you Elijah the prophet before the coming of the great and dreadful day of the LORD.”</p>
                </article>
                <article className="section-card-warm rounded-xl p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--color-accent)]">Verse 6 · The turning</p>
                  <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">“And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers.”</p>
                </article>
              </div>
              <div className="mt-6 rounded-xl border border-[rgba(54,85,143,0.12)] bg-[var(--color-surface-soft)] p-5">
                <h3 className="font-semibold text-[var(--color-primary)]">Questions to consider</h3>
                <ul className="mt-3 list-inside list-disc space-y-2 text-sm leading-6 text-[var(--color-muted)]">
                  <li>What does Malachi say will happen before the day of the LORD?</li>
                  <li>What does it mean for hearts to turn between parents and children?</li>
                  <li>How do Luke 1:17 and Matthew 17:10–13 refer back to this promise?</li>
                </ul>
              </div>
              <a href="#full-teaching" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90">Continue to the full teaching <span aria-hidden="true" className="ml-2">↓</span></a>
            </section>
            <section id="full-teaching" aria-labelledby="full-teaching-title" className="px-6 py-7 sm:px-9 sm:py-9">
              <p className="eyebrow">From the ministry archive</p>
              <h2 id="full-teaching-title" className="mt-2 font-[family-name:var(--font-heading)] text-3xl text-[var(--color-primary)]">Full teaching on Malachi 4:5–6</h2>
              <div className="archive-content mt-5" dangerouslySetInnerHTML={{ __html: content }} />
            </section>
          </> : <div className="archive-content px-6 py-7 sm:px-9 sm:py-9" dangerouslySetInnerHTML={{ __html: content }} />}
          {entry.appPath === "/sermons" ? <div className="px-6 pb-8 sm:px-9"><SmartLink href="/sermons/playlists" className="inline-flex items-center rounded-lg bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white">Open audio and media playlists <span className="ml-2" aria-hidden="true">→</span></SmartLink></div> : null}
        </article>
        <footer className="py-7 text-center text-xs text-[var(--color-muted-soft)]">The Living God Tabernacle · Ministry archive</footer>
      </div>
    </main>
  );
}

export function SourceContentSection({ entry }: { entry: SourceArchiveEntry }) {
  return (
    <section className="professional-panel mt-6 overflow-hidden">
      {entry.audioTracks?.length ? <div className="px-6 pb-8 sm:px-9"><AudioArchive tracks={entry.audioTracks} /></div> : null}
      <div className="archive-content px-6 py-7 sm:px-9 sm:py-9" dangerouslySetInnerHTML={{ __html: entry.content }} />
    </section>
  );
}
