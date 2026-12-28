import Link from "next/link";
import {
  isSponsored,
  getPosts,
  getPostBySlug,
  getPostsByCategoryIds,
  WPPost,
} from "@/lib/wordpress";
import { getPopularSlugs, getTrendingSlugSet } from "@/lib/ga4";
import { HUBS } from "@/lib/hubs";
import LeadStory from "@/components/LeadStory";
import SecondaryStory from "@/components/SecondaryStory";
import ArticleListItem from "@/components/ArticleListItem";
import SectionHeading from "@/components/SectionHeading";
import LineCta from "@/components/LineCta";
import WinterFeature from "@/components/WinterFeature";
import EntrancePrepFeature from "@/components/EntrancePrepFeature";
import Eyebrow from "@/components/Eyebrow";
import PrBadge from "@/components/PrBadge";

import type { Metadata } from "next";

// トップにだけ canonical を置く（ルートの metadata に書くと全ページが "/" を指してしまう）
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const revalidate = 300;

export default async function HomePage() {
  /* ---------- データ取得 ---------- */
  const [latestResult, popularSlugs, trendingSlugs] = await Promise.all([
    // 公開日の新しい順に40本。「最新」は全記事からヒーロー3本を除いた8本なので最低11本あれば足りる。
    // ヒーローと人気フォールバック（researchPosts の先頭11本）は研究記事だけで埋めるため、
    // 比較記事が混ざる分を見込んで多めに取る（40本中29本まで比較記事でも研究記事11本が確保できる）
    getPosts({ perPage: 40 }).catch(() => ({ posts: [] as WPPost[], total: 0, totalPages: 0 })),
    getPopularSlugs(8).catch(() => [] as string[]),
    getTrendingSlugSet().catch(() => new Set<string>()),
  ]);
  const latestPosts = latestResult.posts;

  /* Hub ポスト & 人気記事を並行取得 */
  const [hubData, resolvedPopularRaw] = await Promise.all([
    Promise.all(
      HUBS.map(async (hub) => {
        const { posts } = await getPostsByCategoryIds(hub.wpCategoryIds, { perPage: 4 }).catch(
          () => ({ posts: [] as WPPost[] })
        );
        return { hub, posts };
      })
    ),
    popularSlugs.length > 0
      ? Promise.all(popularSlugs.map((slug) => getPostBySlug(slug).catch(() => null))).then(
          (rs) => rs.filter((p): p is WPPost => p !== null)
        )
      : Promise.resolve([] as WPPost[]),
  ]);

  /* 研究記事と比較（PR）記事の枠を分ける（2026-11-11）。
     トップの「注目」「最新」「よく読まれている」が比較記事で埋まり、研究メディアの顔が見えなかった。
     比較記事は「テーマから探す」の「道具・サプリの選び方」列に集約する。
     ※2026-12-28 に「最新」だけは全記事・日付順へ戻した（理由は下の latestList のコメント）。注目・よく読まれているは研究記事のまま。
     ★振り分けは isSponsored ではなくハブのカテゴリで行う。isSponsored は本文にもしもリンクがあれば真になり、
       中盤に文脈CTA（この記事の内容を実践する道具）を持つ研究記事まで外れてしまうため */
  const gearIds = new Set(HUBS.find((h) => h.id === "gear-supplement")?.wpCategoryIds ?? []);
  const isComparison = (post: WPPost) => post.categories.some((id) => gearIds.has(id));
  const researchPosts = latestPosts.filter((p) => !isComparison(p));
  const resolvedPopular = resolvedPopularRaw.filter((p) => !isComparison(p));

  const popularPosts: WPPost[] =
    resolvedPopular.length > 0 ? resolvedPopular : researchPosts.slice(3, 11);

  /* ページレイアウト用に分配 */
  const lead = researchPosts[0];
  const sub1 = researchPosts[1];
  const sub2 = researchPosts[2];
  /* 「最新」だけは全記事・日付順（2026-12-28）。
     研究記事の 3〜10 本目を出していたため、新着の研究記事はヒーローに消費され、新着の比較記事は除外されて、
     「最新」の先頭が 12/15 で止まって見えた（12/21〜26 の新着が出ていなかった。/blog には出ていた）。
     ヒーロー（研究メディアの顔）と「よく読まれている」は研究記事のままにし、「最新」は全記事から
     ヒーロー表示済みの3本を除いた先頭8本にする。比較記事は ArticleListItem の PR バッジで見分けられる。
     これで公開直後の1本は、研究記事ならヒーロー、比較記事なら「最新」の先頭に必ず出る。
     本番の確認は npm run check:top-latest（scripts/check-top-latest.mjs） */
  const heroIds = new Set([lead, sub1, sub2].filter((p): p is WPPost => !!p).map((p) => p.id));
  const latestList = latestPosts.filter((p) => !heroIds.has(p.id)).slice(0, 8);

  /* ---------- レンダリング ---------- */
  return (
    <div style={{ backgroundColor: "var(--c-paper)" }}>
      {/* ページの主題を示す見出し。デザイン上の先頭はリード記事なので、
          レイアウトを変えずに読み上げ・検索エンジン向けにだけ置く */}
      <h1 className="sr-only">BARREL｜研究に基づくスポーツ科学メディア</h1>
      {/* =====================================================
          Section 1: リード（7/5 グリッド）
          ===================================================== */}
      <section
        style={{ borderBottom: "1px solid var(--c-line)" }}
        aria-label="注目記事"
      >
        <div
          className="mx-auto px-4 py-s-7"
          style={{ maxWidth: 1240 }}
        >
          <div className="grid grid-cols-12 gap-s-5 lg:gap-s-6">
            {/* Lead: 7 col */}
            <div className="col-span-12 lg:col-span-7">
              {lead ? (
                <LeadStory post={lead} trending={trendingSlugs.has(lead.slug)} />
              ) : (
                <p style={{ color: "var(--c-ink-muted)" }}>記事を取得できませんでした</p>
              )}
            </div>

            {/* Secondary: 5 col（デスクトップのみ表示） */}
            <div
              className="hidden lg:flex lg:col-span-5 flex-col gap-s-5"
              style={{ borderLeft: "1px solid var(--c-line)", paddingLeft: "var(--s-6)" }}
            >
              {sub1 && <SecondaryStory post={sub1} trending={trendingSlugs.has(sub1.slug)} />}
              {sub2 && <SecondaryStory post={sub2} trending={trendingSlugs.has(sub2.slug)} />}
            </div>

            {/* モバイル: Secondaryを縦並び表示 */}
            {sub1 && (
              <div className="col-span-12 lg:hidden" style={{ borderTop: "1px solid var(--c-line)", paddingTop: "var(--s-5)" }}>
                <SecondaryStory post={sub1} trending={trendingSlugs.has(sub1.slug)} />
              </div>
            )}
            {sub2 && (
              <div className="col-span-12 lg:hidden">
                <SecondaryStory post={sub2} trending={trendingSlugs.has(sub2.slug)} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 高校入学準備の枠（2026-12-15）。冬特集とは別枠で、lib/entrancePrep.ts の期間（2026-12-21〜2027-01-31）だけ出る。
          期間外は何も描画しないので、下の冬特集と以降の構成はそのまま。ハブページ /entrance-prep への入口だけの短い枠なので、
          リンク集の長い冬特集より上に置く */}
      <EntrancePrepFeature />

      {/* 特集枠（2026-11-19）。大会期間は神宮大会版、11/25 以降は冬の体づくり特集。中身と切り替えは components/WinterFeature.tsx。
          リードの直後に置く: スマホでリードの次に目に入り、研究メディアの顔（リード）は先頭のまま、
          「テーマから探す」（S1でハブを最新の上へ上げた構成）も最新の上に残る */}
      <WinterFeature />

      {/* =====================================================
          Section 2: テーマ別（全幅緑帯）。2026-11-11 に最新の上へ移した（ハブへの導線をページ下部から上げる）
          ===================================================== */}
      <section className="line-band" aria-label="テーマ別記事">
        <div className="mx-auto px-4 py-s-7" style={{ maxWidth: 1240 }}>
          <Eyebrow className="text-barrel-beige mb-s-2">TOPIC</Eyebrow>
          <h2
            className="mb-s-7"
            style={{
              fontFamily: "var(--f-display)",
              fontSize: "var(--t-2xl)",
              fontWeight: 700,
              color: "var(--c-beige)",
              letterSpacing: "0.02em",
              fontFeatureSettings: '"palt" 1',
            }}
          >
            テーマから探す
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-s-5">
            {hubData.map(({ hub, posts }) => (
              <div
                key={hub.id}
                style={{
                  borderTop: "1px solid rgba(255,255,255,0.2)",
                  paddingTop: "var(--s-4)",
                }}
              >
                {/* Hub ラベル */}
                <h3
                  className="mb-s-1"
                  style={{
                    fontFamily: "var(--f-display)",
                    fontSize: "var(--t-lg)",
                    fontWeight: 700,
                    color: "var(--c-beige)",
                    letterSpacing: "0.02em",
                  }}
                >
                  {hub.label}
                </h3>

                {/* Tagline */}
                <p
                  className="mb-s-4"
                  style={{
                    fontFamily: "var(--f-body)",
                    fontSize: "var(--t-xs)",
                    color: "rgba(232,213,176,0.7)",
                    lineHeight: 1.6,
                  }}
                >
                  {hub.tagline}
                </p>

                {/* 最新 3 記事 */}
                {posts.length > 0 && (
                  <ul className="mb-s-4">
                    {posts.slice(0, 3).map((post) => (
                      <li
                        key={post.id}
                        style={{
                          borderBottom: "1px solid rgba(255,255,255,0.12)",
                          paddingBlock: "var(--s-2)",
                        }}
                      >
                        <Link
                          href={`/articles/${post.slug}`}
                          className="block transition-opacity hover:opacity-80"
                          style={{
                            fontFamily: "var(--f-body)",
                            fontSize: "var(--t-xs)",
                            color: "rgba(232,213,176,0.9)",
                            lineHeight: 1.5,
                          }}
                        >
                          <span
                            className="line-clamp-2 block"
                            dangerouslySetInnerHTML={{ __html: post.title.rendered }}
                          />
                          {isSponsored(post) && (
                            <PrBadge sponsored tone="band" className="mt-1 inline-block" />
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                {/* すべて見るリンク */}
                <Link
                  href={`/hub/${hub.id}`}
                  className="transition-opacity hover:opacity-80"
                  style={{
                    fontFamily: "var(--f-utility)",
                    fontSize: "var(--t-xs)",
                    color: "var(--c-beige)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  このテーマをすべて見る →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================
          Section 3: 最新（8/4 グリッド）。最新は全記事（比較記事も含む）からヒーロー表示分を除いた日付順、
          よく読まれているは研究記事だけ
          ===================================================== */}
      <section aria-label="最新記事">
        <div
          className="mx-auto px-4 py-s-7"
          style={{ maxWidth: 1240 }}
        >
          <div className="grid grid-cols-12 gap-s-6">
            {/* 最新リスト: 8 col */}
            <div className="col-span-12 lg:col-span-8">
              <SectionHeading
                title="最新"
                allHref="/blog"
                allLabel="すべて見る →"
              />
              {latestList.length > 0 ? (
                latestList.map((post) => (
                  <ArticleListItem
                    key={post.id}
                    post={post}
                    showThumbnail
                    trending={trendingSlugs.has(post.slug)}
                  />
                ))
              ) : (
                <p style={{ color: "var(--c-ink-muted)", fontFamily: "var(--f-body)" }}>
                  記事がありません
                </p>
              )}
            </div>

            {/* よく読まれている: 4 col */}
            <div
              className="col-span-12 lg:col-span-4"
              style={{
                borderLeft: "1px solid var(--c-line)",
                paddingLeft: "var(--s-5)",
              }}
            >
              <SectionHeading title="よく読まれている" />
              {popularPosts.length > 0 && (
                <ol aria-label="人気記事ランキング">
                  {popularPosts.slice(0, 8).map((post, i) => (
                    <li
                      key={post.id}
                      style={{ borderBottom: "1px solid var(--c-line)" }}
                    >
                      <Link
                        href={`/articles/${post.slug}`}
                        className="flex gap-s-3 items-start py-s-3 min-h-[44px] transition-opacity hover:opacity-75"
                      >
                        {/* 番号: Oswald 大文字 */}
                        <span
                          aria-hidden="true"
                          className="flex-shrink-0 w-7 text-right leading-none pt-0.5"
                          style={{
                            fontFamily: "var(--f-utility)",
                            fontSize: "var(--t-xl)",
                            fontWeight: 500,
                            color: "var(--c-ink-muted)",
                          }}
                        >
                          {i + 1}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span
                            className="line-clamp-3 block"
                            style={{
                              fontFamily: "var(--f-display)",
                              fontSize: "var(--t-sm)",
                              fontWeight: 700,
                              color: "var(--c-ink)",
                              lineHeight: 1.5,
                              letterSpacing: "0.02em",
                            }}
                            dangerouslySetInnerHTML={{ __html: post.title.rendered }}
                          />
                          {isSponsored(post) && (
                            <PrBadge sponsored className="mt-1 inline-block" />
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          Section 4: LINE CTA
          ===================================================== */}
      <LineCta />

      {/* =====================================================
          Section 5: BARRELの編集方針（E-E-A-T）
          ===================================================== */}
      <section
        style={{ borderTop: "1px solid var(--c-line)" }}
        aria-label="BARRELの編集方針"
      >
        <div className="mx-auto px-4 py-s-7" style={{ maxWidth: 1240 }}>
          <Eyebrow className="mb-s-4">ABOUT BARREL</Eyebrow>
          <h2
            className="mb-s-6"
            style={{
              fontFamily: "var(--f-display)",
              fontSize: "var(--t-xl)",
              fontWeight: 700,
              color: "var(--c-ink)",
              letterSpacing: "0.02em",
            }}
          >
            BARRELの編集方針
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-s-6">
            {/* 列1 */}
            <div style={{ borderTop: "3px solid var(--c-green)", paddingTop: "var(--s-4)" }}>
              <h3
                className="mb-s-3"
                style={{
                  fontFamily: "var(--f-display)",
                  fontSize: "var(--t-base)",
                  fontWeight: 700,
                  color: "var(--c-ink)",
                }}
              >
                出典は一次・二次情報のみ
              </h3>
              <p
                className="mb-s-4"
                style={{
                  fontFamily: "var(--f-body)",
                  fontSize: "var(--t-sm)",
                  color: "var(--c-ink-muted)",
                  lineHeight: 1.75,
                }}
              >
                掲載する情報は査読済み論文・公的機関の発表・一次文献に限定します。
                憶測や二次引用の孫引きは行いません。
              </p>
              <Link
                href="/about"
                style={{
                  fontFamily: "var(--f-body)",
                  fontSize: "var(--t-xs)",
                  color: "var(--c-green)",
                  borderBottom: "1px solid var(--c-green)",
                }}
                className="transition-opacity hover:opacity-70"
              >
                詳しく読む
              </Link>
            </div>

            {/* 列2 */}
            <div style={{ borderTop: "3px solid var(--c-green)", paddingTop: "var(--s-4)" }}>
              <h3
                className="mb-s-3"
                style={{
                  fontFamily: "var(--f-display)",
                  fontSize: "var(--t-base)",
                  fontWeight: 700,
                  color: "var(--c-ink)",
                }}
              >
                PR表記の方針
              </h3>
              <p
                className="mb-s-4"
                style={{
                  fontFamily: "var(--f-body)",
                  fontSize: "var(--t-sm)",
                  color: "var(--c-ink-muted)",
                  lineHeight: 1.75,
                }}
              >
                広告・提供記事・アフィリエイトリンクには、記事冒頭または
                リンク近傍に「PR」を必ず表記します。
              </p>
              <Link
                href="/about"
                style={{
                  fontFamily: "var(--f-body)",
                  fontSize: "var(--t-xs)",
                  color: "var(--c-green)",
                  borderBottom: "1px solid var(--c-green)",
                }}
                className="transition-opacity hover:opacity-70"
              >
                詳しく読む
              </Link>
            </div>

            {/* 列3 */}
            <div style={{ borderTop: "3px solid var(--c-green)", paddingTop: "var(--s-4)" }}>
              <h3
                className="mb-s-3"
                style={{
                  fontFamily: "var(--f-display)",
                  fontSize: "var(--t-base)",
                  fontWeight: 700,
                  color: "var(--c-ink)",
                }}
              >
                誤りの訂正方針
              </h3>
              <p
                className="mb-s-4"
                style={{
                  fontFamily: "var(--f-body)",
                  fontSize: "var(--t-sm)",
                  color: "var(--c-ink-muted)",
                  lineHeight: 1.75,
                }}
              >
                事実誤認が判明した場合は、訂正箇所と日時を記事末尾に明記し
                修正します。削除・無断改変は行いません。
              </p>
              <Link
                href="/about"
                style={{
                  fontFamily: "var(--f-body)",
                  fontSize: "var(--t-xs)",
                  color: "var(--c-green)",
                  borderBottom: "1px solid var(--c-green)",
                }}
                className="transition-opacity hover:opacity-70"
              >
                詳しく読む
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
