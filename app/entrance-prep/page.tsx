import type { Metadata } from "next";
import Link from "next/link";
import { getPostBySlug, isSponsored, type WPPost } from "@/lib/wordpress";
import Breadcrumbs from "@/components/Breadcrumbs";
import Eyebrow from "@/components/Eyebrow";
import SectionHeading from "@/components/SectionHeading";
import PrBadge from "@/components/PrBadge";
import LineCta from "@/components/LineCta";
import {
  ENTRANCE_ARTICLE_COPY,
  ENTRANCE_COST_CHECKLIST,
  ENTRANCE_PREP_ARTICLE_PATH,
  ENTRANCE_PREP_COPY,
  ENTRANCE_PREP_PATH,
  ENTRANCE_SECTIONS,
} from "@/lib/entrancePrep";

/**
 * 中3・保護者向け「高校入学準備」ハブ（2026-12-15 追加）。構成と文言は lib/entrancePrep.ts。
 * 期間に関係なく残すページ（期間で消えるのはトップの枠だけ）。
 * 既存記事は表示のたびに getPostBySlug で引き直し、取れなかった記事・グループは出さない。
 */
export const metadata: Metadata = {
  title: ENTRANCE_PREP_COPY.short, // layout の template が「| BARREL」を付ける
  description: ENTRANCE_PREP_COPY.lead,
  alternates: { canonical: ENTRANCE_PREP_PATH },
};

export const revalidate = 300;

const bodyStyle = {
  fontFamily: "var(--f-body)",
  fontSize: "var(--t-base)",
  color: "var(--c-ink)",
  lineHeight: 1.75,
  maxWidth: 760,
} as const;

const groupHeadingStyle = {
  fontFamily: "var(--f-display)",
  fontSize: "var(--t-base)",
  fontWeight: 700,
  letterSpacing: "0.02em",
  color: "var(--c-ink)",
} as const;

export default async function EntrancePrepPage() {
  const sections = await Promise.all(
    ENTRANCE_SECTIONS.map(async (s) => ({
      ...s,
      groups: (
        await Promise.all(
          s.groups.map(async (g) => ({
            label: g.label,
            note: g.note,
            posts: (await Promise.all(g.slugs.map((slug) => getPostBySlug(slug).catch(() => null)))).filter(
              (p): p is WPPost => p !== null
            ),
          }))
        )
      ).filter((g) => g.posts.length > 0),
    }))
  );

  return (
    <div style={{ backgroundColor: "var(--c-paper)", minHeight: "100vh" }}>
      <div className="mx-auto px-4" style={{ maxWidth: 1240 }}>
        <Breadcrumbs items={[{ label: "ホーム", href: "/" }, { label: ENTRANCE_PREP_COPY.short }]} />
      </div>

      <header
        style={{
          borderBottom: "1px solid var(--c-line)",
          paddingBottom: "var(--s-6)",
          marginBottom: "var(--s-7)",
        }}
      >
        <div className="mx-auto px-4" style={{ maxWidth: 1240 }}>
          <Eyebrow className="mb-s-2">{ENTRANCE_PREP_COPY.short}</Eyebrow>
          <h1 className="title-hero mb-s-3">{ENTRANCE_PREP_COPY.title}</h1>
          <p className="dek" style={{ maxWidth: 760 }}>
            {ENTRANCE_PREP_COPY.lead}
          </p>
          <nav aria-label="このページの内容" className="mt-s-5">
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-s-6">
              {sections.map((s, i) => (
                <li key={s.id} style={{ borderBottom: "1px solid var(--c-line)" }}>
                  <a
                    href={`#${s.id}`}
                    className="flex gap-s-3 items-baseline py-s-3 min-h-[44px] transition-opacity hover:opacity-75"
                    style={{ fontFamily: "var(--f-body)", fontSize: "var(--t-sm)", color: "var(--c-ink)" }}
                  >
                    <span
                      aria-hidden="true"
                      style={{ fontFamily: "var(--f-utility)", fontWeight: 500, color: "var(--c-ink-muted)" }}
                    >
                      {i + 1}
                    </span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      <div className="mx-auto px-4 pb-s-8" style={{ maxWidth: 1240 }}>
        {sections.map((s, i) => (
          <section
            key={s.id}
            id={s.id}
            aria-label={s.title}
            className="mb-s-8"
            style={{ scrollMarginTop: "calc(var(--header-h) + var(--s-4))" }}
          >
            <SectionHeading title={`${i + 1}. ${s.title}`} />

            {s.caution && (
              <p
                role="note"
                className="mb-s-5"
                style={{
                  ...bodyStyle,
                  fontSize: "var(--t-sm)",
                  backgroundColor: "var(--c-paper-2)",
                  borderLeft: "3px solid var(--c-green)",
                  padding: "var(--s-4)",
                }}
              >
                {s.caution}
              </p>
            )}

            <p className="mb-s-5" style={bodyStyle}>
              {s.body}
            </p>

            {s.id === "strong-school" && (
              <Link
                href={ENTRANCE_PREP_ARTICLE_PATH}
                className="block py-s-4 transition-opacity hover:opacity-75"
                style={{ borderTop: "1px solid var(--c-line)", borderBottom: "1px solid var(--c-line)", maxWidth: 760 }}
              >
                <span
                  className="block"
                  style={{
                    fontFamily: "var(--f-display)",
                    fontSize: "var(--t-lg)",
                    fontWeight: 700,
                    letterSpacing: "0.02em",
                    color: "var(--c-ink)",
                    lineHeight: 1.5,
                  }}
                >
                  {ENTRANCE_ARTICLE_COPY.title}
                </span>
                <span
                  className="block mt-s-2"
                  style={{ fontFamily: "var(--f-body)", fontSize: "var(--t-sm)", color: "var(--c-ink-muted)", lineHeight: 1.7 }}
                >
                  {ENTRANCE_ARTICLE_COPY.description}
                </span>
              </Link>
            )}

            {s.steps && (
              <ol className="mb-s-6 list-decimal pl-s-5" style={bodyStyle}>
                {s.steps.map((step) => (
                  <li key={step} className="py-s-1">
                    {step}
                  </li>
                ))}
              </ol>
            )}

            {s.groups.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-s-6 gap-y-s-5">
                {s.groups.map(({ label, note, posts }) => (
                  <div key={label}>
                    <h3 className="mb-s-2" style={groupHeadingStyle}>
                      {label}
                    </h3>
                    <ul>
                      {posts.map((post) => (
                        <li key={post.id} style={{ borderBottom: "1px solid var(--c-line)" }}>
                          <Link
                            href={`/articles/${post.slug}`}
                            className="block py-s-3 min-h-[44px] transition-opacity hover:opacity-75"
                            style={{
                              fontFamily: "var(--f-body)",
                              fontSize: "var(--t-sm)",
                              color: "var(--c-ink)",
                              lineHeight: 1.5,
                            }}
                          >
                            <span className="block" dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
                            {isSponsored(post) && <PrBadge sponsored className="mt-1 inline-block" />}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {note && (
                      <p
                        className="mt-s-2"
                        style={{
                          fontFamily: "var(--f-body)",
                          fontSize: "var(--t-xs)",
                          color: "var(--c-ink-muted)",
                          lineHeight: 1.7,
                        }}
                      >
                        {note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {s.id === "gear-cost" && (
              <div className="mt-s-7" style={{ maxWidth: 760 }}>
                <h3 className="mb-s-2" style={groupHeadingStyle}>
                  入学先に確認する項目リスト
                </h3>
                <p
                  className="mb-s-3"
                  style={{ fontFamily: "var(--f-body)", fontSize: "var(--t-sm)", color: "var(--c-ink-muted)", lineHeight: 1.7 }}
                >
                  金額は学校・部によって違います。説明会や入学手続きの資料で分からない項目は、入学先に直接たずねてください。
                </p>
                <dl>
                  {ENTRANCE_COST_CHECKLIST.map(({ item, ask }) => (
                    <div
                      key={item}
                      className="py-s-3 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-s-4"
                      style={{ borderBottom: "1px solid var(--c-line)" }}
                    >
                      <dt
                        style={{
                          fontFamily: "var(--f-display)",
                          fontSize: "var(--t-sm)",
                          fontWeight: 700,
                          color: "var(--c-ink)",
                        }}
                      >
                        {item}
                      </dt>
                      <dd
                        style={{ fontFamily: "var(--f-body)", fontSize: "var(--t-sm)", color: "var(--c-ink)", lineHeight: 1.7 }}
                      >
                        {ask}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </section>
        ))}
      </div>

      <LineCta />
    </div>
  );
}
