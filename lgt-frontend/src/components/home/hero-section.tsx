import { highlights } from "@/features/home/content";
import type { ApiResponse } from "@/features/home/types";
import { getAbsoluteUrl } from "@/features/home/data";
import { SmartLink } from "@/components/home/smart-link";

interface HeroSectionProps {
  data: ApiResponse;
}

export function HeroSection({ data }: HeroSectionProps) {
  const activeModules = data.modules.filter((module) => module.active).length;

  return (
    <section aria-labelledby="hero-title" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
      <div className="professional-panel relative overflow-hidden p-7 sm:p-10">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(195,148,58,0.45),transparent)]" />
        <div className="hero-kicker mb-5">A House of Worship and Hope</div>
        <h1
          id="hero-title"
          className="max-w-4xl font-[family-name:var(--font-heading)] text-5xl leading-[0.98] text-[var(--color-primary)] sm:text-6xl xl:text-7xl"
        >
          Come into a warmer, prayerful church experience shaped for belonging and renewal.
        </h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-[var(--color-muted)] sm:text-xl">
          {data.vision} Every detail is meant to feel reassuring, spiritually uplifting, and deeply
          human for families, children, and every believer looking for a place to rest, grow, and
          worship together.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <SmartLink
            href={getAbsoluteUrl(data.churchInfo.socialLinks.youtube)}
            className="button-primary px-6 py-3"
            aria-label="Join the live broadcast on YouTube"
          >
            Join the Broadcast
          </SmartLink>
          <SmartLink href="/services" className="button-secondary px-6 py-3">
            Plan Your Visit
          </SmartLink>
        </div>

        <div className="mt-8 grid gap-4 border-t border-[rgba(54,85,143,0.1)] pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-muted-soft)]">
              Gathering Rhythm
            </p>
            <p className="mt-2 text-base font-semibold text-[var(--color-primary)]">
              {data.churchInfo.serviceTime}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-muted-soft)]">
              Active Ministry Spaces
            </p>
            <p className="mt-2 text-base font-semibold text-[var(--color-primary)]">
              {activeModules} pathways serving the church family
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-muted-soft)]">
              Pastoral Tone
            </p>
            <p className="mt-2 text-base font-semibold text-[var(--color-primary)]">
              Grace-filled, Scripture-rooted, community-led
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {highlights.map((highlight) => (
            <article
              key={highlight.title}
              className="section-card-soft floating-card rounded-lg p-5"
            >
              <h2 className="font-[family-name:var(--font-heading)] text-2xl text-[var(--color-primary)]">
                {highlight.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-[var(--color-muted)]">{highlight.text}</p>
            </article>
          ))}
        </div>
      </div>

      <aside aria-label="Foundation scripture and leadership welcome" className="grid gap-5">
        <div className="relative overflow-hidden rounded-lg bg-[linear-gradient(145deg,#36558f,#7654a5_58%,#263968)] p-7 text-white shadow-[0_24px_60px_rgba(54,85,143,0.24)] sm:p-8">
          <div className="pointer-events-none absolute -right-12 top-0 h-36 w-36 rounded-full bg-[rgba(255,255,255,0.09)] blur-3xl" />
          <div className="pointer-events-none absolute left-6 top-0 h-px w-32 bg-[linear-gradient(90deg,rgba(255,255,255,0.55),transparent)]" />
          <p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-[#f4d68e]">Our foundation scripture</p>
          <h2 className="relative mt-3 font-[family-name:var(--font-heading)] text-3xl leading-tight sm:text-4xl">Malachi 4:5–6</h2>
          <blockquote className="relative mt-5 border-l-2 border-[#e1bd69] pl-4 font-[family-name:var(--font-heading)] text-lg leading-relaxed text-white sm:text-xl">
            “Behold, I will send you Elijah the prophet before the coming of the great and dreadful day of the LORD: And he shall turn the heart of the fathers to the children, and the heart of the children to their fathers, lest I come and smite the earth with a curse.”
          </blockquote>
          <p className="relative mt-3 text-xs font-medium text-white/75">King James Version</p>
          <SmartLink href="/malachi-4-5-6/" className="relative mt-6 inline-flex min-h-11 items-center rounded-md bg-white px-5 py-3 text-sm font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-surface-strong)]">
            Read the full teaching <span aria-hidden="true" className="ml-2">→</span>
          </SmartLink>
        </div>

        <div className="section-card-warm rounded-lg p-7">
          <p className="eyebrow">Pastor&apos;s Welcome</p>
          <h2 className="mt-3 font-[family-name:var(--font-heading)] text-3xl text-[var(--color-primary)]">
            {data.leadership.pastor}
          </h2>
          <p className="mt-4 text-base leading-8 text-[var(--color-muted)]">{data.leadership.message}</p>
          <p className="mt-5 text-sm leading-7 text-[var(--color-muted-soft)]">
            We want every visitor to feel seen, safe, and encouraged from the moment they arrive.
          </p>
        </div>
      </aside>
    </section>
  );
}
