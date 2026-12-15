import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import Eyebrow from "@/components/Eyebrow";
import LineCta from "@/components/LineCta";
import { formatDateDot } from "@/lib/wordpress";
import {
  ENTRANCE_ARTICLE_COPY,
  ENTRANCE_PREP_ARTICLE_PATH,
  ENTRANCE_PREP_COPY,
  ENTRANCE_PREP_PATH,
} from "@/lib/entrancePrep";

/**
 * 「高校入学準備」ハブの入口記事（2026-12-15 追加）。
 *
 * ・通常の記事は Supabase にあり記事生成パイプラインが書くが、この1本はハブ専用の入口なので
 *   静的ページとしてリポジトリに置く（/legal/data-deletion と同じ扱い。記事一覧・カテゴリには混ざらない）
 * ・結論を断定しない。考える観点（練習環境・出場機会・指導・本人の継続）を分けて示すだけ
 * ・統計値・研究結果・金額・個人の経歴は書かない。足すときは出典を確かめてから
 */
const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.getabarrel.com";

export const metadata: Metadata = {
  title: ENTRANCE_ARTICLE_COPY.title,
  description: ENTRANCE_ARTICLE_COPY.description,
  alternates: { canonical: ENTRANCE_PREP_ARTICLE_PATH },
  openGraph: {
    type: "article",
    title: ENTRANCE_ARTICLE_COPY.title,
    description: ENTRANCE_ARTICLE_COPY.description,
    publishedTime: ENTRANCE_ARTICLE_COPY.published,
    modifiedTime: ENTRANCE_ARTICLE_COPY.modified,
  },
};

/** 4つの観点。本文の各節と末尾の一覧の両方をここから出す（文言の食い違いを作らない） */
const VIEWPOINTS: Array<{ id: string; title: string; paragraphs: string[]; checks: string[] }> = [
  {
    id: "environment",
    title: "練習環境",
    paragraphs: [
      "グラウンド、室内練習場、トレーニング器具といった設備は、学校によって差があります。ただ、設備があることと、自分がそれを使えることは別です。部員が多ければ、一人が打つ・投げる・器具を使う時間は短くなることがあります。設備が限られた学校でも、人数が少なければ一人あたりの練習量を確保しやすいことがあります。",
      "見るのは「何があるか」より「入学後の自分がどれくらい使えるか」です。",
    ],
    checks: [
      "平日と休日の練習時間、練習場所までの移動",
      "学年ごとの練習の分け方（1年生が何をしているか）",
      "雨の日や冬の練習の内容",
    ],
  },
  {
    id: "playing-time",
    title: "出場機会",
    paragraphs: [
      "試合でしか経験できないことがあります。一方で、試合に出られない期間に体づくりや基礎練習に集中できることを良いと考える見方もあります。どちらが自分に合うかは、選手によって違います。",
      "公式戦のベンチ入りだけでなく、練習試合や下級生の試合がどのくらい組まれているかを確かめると、入学後の過ごし方を具体的に思い描けます。",
    ],
    checks: [
      "部員数と、学年ごとの人数",
      "練習試合の頻度、下級生だけの試合があるか",
      "自分の守備位置に同学年・上級生が何人いるか",
    ],
  },
  {
    id: "coaching",
    title: "指導",
    paragraphs: [
      "指導者の人数や役割分担は学校ごとに違います。チーム全体への指導が中心の学校もあれば、一人ずつ見る時間を取る学校もあります。技術のほかに、トレーニング、食事、怪我をしたときの対応を誰が見ているかも学校によって異なります。",
      "評判や実績からは、自分がどう指導されるかまでは分かりません。見学や説明会で、練習の様子と選手への声のかけ方を自分の目で見るのが確かです。",
    ],
    checks: [
      "指導者の人数と、それぞれが担当していること",
      "トレーニングや食事について教わる機会があるか",
      "怪我をしたときの練習の扱い、医療機関との連携があるか",
    ],
  },
  {
    id: "continuity",
    title: "本人の継続",
    paragraphs: [
      "どの学校に入っても、3年間続けられなければ伸びる時間そのものが短くなります。続けられるかどうかは、野球の実力だけでなく、通学時間、睡眠、食事、学業との両立、寮生活が合うかといった生活の条件に左右されます。",
      "「この学校で3年間、怪我なく通い続ける自分」を具体的に思い描けるかを、本人と保護者で話しておくと判断しやすくなります。",
    ],
    checks: [
      "通学時間と、起きる時刻・寝る時刻の見通し",
      "寮の場合は、食事・洗濯・休日の過ごし方",
      "学業との両立（試験前の練習の扱いなど）",
    ],
  },
];

const proseClass =
  "prose-barrel mt-8 [&_p]:mb-s-4 [&_p]:leading-[1.75] [&_ul]:list-disc [&_ul]:pl-s-5 [&_ul]:mb-s-4 [&_li]:py-s-1 [&_li]:leading-[1.75]";

export default function StrongSchoolArticlePage() {
  const canonical = `${BASE_URL}${ENTRANCE_PREP_ARTICLE_PATH}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: ENTRANCE_ARTICLE_COPY.title,
    description: ENTRANCE_ARTICLE_COPY.description,
    datePublished: ENTRANCE_ARTICLE_COPY.published,
    dateModified: ENTRANCE_ARTICLE_COPY.modified,
    author: { "@type": "Organization", name: "BARREL編集部", url: `${BASE_URL}/about` },
    publisher: {
      "@type": "Organization",
      name: "BARREL編集部",
      logo: { "@type": "ImageObject", url: `${BASE_URL}/logo/barrel-logo.png` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10" style={{ color: "var(--c-ink, #14201A)" }}>
        <Breadcrumbs
          items={[
            { label: "ホーム", href: "/" },
            { label: ENTRANCE_PREP_COPY.short, href: ENTRANCE_PREP_PATH },
            { label: "強豪校でなければ伸びないのか" },
          ]}
        />

        <article>
          <Eyebrow>{ENTRANCE_PREP_COPY.short}</Eyebrow>
          <h1 className="title-hero mt-2 mb-4">{ENTRANCE_ARTICLE_COPY.title}</h1>
          <p className="dek mb-6">{ENTRANCE_ARTICLE_COPY.description}</p>

          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs mb-8"
            style={{ color: "var(--c-ink-muted, #5F6B64)" }}
          >
            <time dateTime={ENTRANCE_ARTICLE_COPY.published}>公開 {formatDateDot(ENTRANCE_ARTICLE_COPY.published)}</time>
            {ENTRANCE_ARTICLE_COPY.modified !== ENTRANCE_ARTICLE_COPY.published && (
              <time dateTime={ENTRANCE_ARTICLE_COPY.modified}>更新 {formatDateDot(ENTRANCE_ARTICLE_COPY.modified)}</time>
            )}
            <Link href="/about" className="hover:underline transition-colors" style={{ color: "var(--c-ink-muted, #5F6B64)" }}>
              BARREL編集部
            </Link>
          </div>

          <div className={proseClass} style={{ maxWidth: 760 }}>
            <p>
              「強豪校に入らないと伸びない」と言い切ることも、「どこに入っても本人次第」と言い切ることも、この記事ではしません。伸び方は学校の名前ひとつでは決まらず、いくつかの条件の組み合わせで変わると考えられるからです。
            </p>
            <p>
              ここでは、その条件を練習環境・出場機会・指導・本人の継続の4つに分けます。進学先を選んでいる途中の人は比べる観点として、すでに決まった人は入学前に確かめておく点として使ってください。
            </p>
            <p
              role="note"
              style={{
                fontSize: "var(--t-sm)",
                backgroundColor: "var(--c-paper-2)",
                borderLeft: "3px solid var(--c-green)",
                padding: "var(--s-4)",
              }}
            >
              この記事は考える観点を整理したもので、研究データや統計にもとづいて「どちらが伸びる」と結論を出すものではありません。学校ごとの事情は、説明会・見学・入学先への問い合わせで確かめてください。
            </p>

            {VIEWPOINTS.map((v, i) => (
              <section key={v.id} aria-labelledby={v.id}>
                <h2 id={v.id}>
                  {i + 1}. {v.title}
                </h2>
                {v.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                <h3>確かめること</h3>
                <ul>
                  {v.checks.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </section>
            ))}

            <h2 id="summary">4つを並べて見る</h2>
            <p>
              4つすべてがそろう学校を探すより、自分にとってどれが大事かを先に決めるほうが比べやすくなります。強豪校が合う選手もいれば、別の学校のほうが合う選手もいます。
            </p>
            <ul>
              {VIEWPOINTS.map((v) => (
                <li key={v.id}>
                  <a href={`#${v.id}`}>{v.title}</a>：{v.checks[0]}など
                </li>
              ))}
            </ul>
            <p>
              進学先がどこであっても、入学までにできる準備は共通しています。食事・睡眠・練習量の記録から始める体づくり、怪我をしない準備、用具と費用の確認は、
              <Link href={ENTRANCE_PREP_PATH}>高校入学準備のまとめ</Link>
              に順番に並べています。
            </p>
          </div>
        </article>
      </div>

      <LineCta />
    </>
  );
}
