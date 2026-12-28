#!/usr/bin/env node
/**
 * トップ「最新」セクションの公開後チェック（2026-12-28 週次監査 提案1）。
 *
 * トップ（/）と記事一覧（/blog）の HTML を取得し、次を確かめる。
 *   a) /blog 先頭（公開日が最も新しい1本）がトップのどこか（注目記事 or 最新記事）に出ている
 *   b) 「最新」セクション（aria-label="最新記事"）の記事列が、/blog の日付順から
 *      ヒーロー（aria-label="注目記事"）に出ている記事を除いた先頭8本と一致する
 *
 * 使い方: npm run check:top-latest
 *         TOP_URL=http://localhost:3000 npm run check:top-latest
 * 失敗時は理由を表示して exit 1。Node 標準のみ（fetch は Node 18+）。
 *
 * 注意: トップと /blog はどちらも revalidate=300 の ISR なので、公開直後は数分ずれて失敗することがある。
 *       その場合は数分おいて再実行する。
 */

const BASE = (process.env.TOP_URL || "https://www.getabarrel.com").replace(/\/+$/, "");
const LATEST_COUNT = 8;

/** lib/wordpress.ts normalizeSlug と同じ考え方: 一度 decode して encode し、小文字にそろえる */
function normalizeSlug(raw) {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // 壊れたエンコードはそのまま
  }
  return encodeURIComponent(decoded).toLowerCase();
}

/** HTML 片から /articles/<slug> の slug を出現順・重複なしで取り出す（ヒーローはPC/スマホで同じ記事を2回描画する） */
function extractSlugs(html) {
  const seen = new Set();
  const out = [];
  for (const m of html.matchAll(/href="\/articles\/([^"?#\/]+)[^"]*"/g)) {
    const slug = normalizeSlug(m[1]);
    if (!seen.has(slug)) {
      seen.add(slug);
      out.push(slug);
    }
  }
  return out;
}

/** aria-label を持つ <section> の中身を切り出す（このページの対象セクションは入れ子の section を持たない） */
function sliceSection(html, label) {
  const at = html.indexOf(`aria-label="${label}"`);
  if (at < 0) return null;
  const start = html.lastIndexOf("<section", at);
  const end = html.indexOf("</section>", at);
  if (start < 0 || end < 0) return null;
  return html.slice(start, end);
}

async function fetchHtml(url) {
  const res = await fetch(url, { headers: { "user-agent": "barrel-check-top-latest" }, redirect: "follow" });
  if (!res.ok) throw new Error(`${url} が HTTP ${res.status}`);
  return res.text();
}

function short(slug) {
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {}
  return s.length > 40 ? `${s.slice(0, 40)}…` : s;
}

async function main() {
  console.log(`対象: ${BASE}`);
  const [topHtml, blogHtml] = await Promise.all([fetchHtml(`${BASE}/`), fetchHtml(`${BASE}/blog`)]);

  const failures = [];

  const blogSlugs = extractSlugs(blogHtml);
  if (blogSlugs.length === 0) {
    console.error("NG: /blog から記事リンクを取得できなかった");
    process.exit(1);
  }

  const heroHtml = sliceSection(topHtml, "注目記事");
  const latestHtmlFull = sliceSection(topHtml, "最新記事");
  if (!heroHtml) failures.push('トップに aria-label="注目記事" のセクションが見つからない');
  if (!latestHtmlFull) failures.push('トップに aria-label="最新記事" のセクションが見つからない');
  if (failures.length > 0) {
    failures.forEach((f) => console.error(`NG: ${f}`));
    process.exit(1);
  }

  // 「最新記事」セクションには「よく読まれている」（人気記事ランキング）も同居しているので、その見出しの手前で切る。
  // 記事行の人気印（TrendingBadge）にも「よく読まれている」の文字があるため、素の文字列ではなく見出し要素で探す
  const rankAt = latestHtmlFull.indexOf('aria-label="人気記事ランキング"');
  const headingMatch = latestHtmlFull.match(/<h2[^>]*>\s*よく読まれている\s*<\/h2>/);
  const popularHeadingAt = headingMatch ? headingMatch.index : -1;
  const cutAt = [rankAt, popularHeadingAt].filter((i) => i >= 0).sort((a, b) => a - b)[0];
  const latestHtml = cutAt === undefined ? latestHtmlFull : latestHtmlFull.slice(0, cutAt);

  const heroSlugs = extractSlugs(heroHtml);
  const latestSlugs = extractSlugs(latestHtml);
  const topSlugs = new Set([...heroSlugs, ...latestSlugs]);

  console.log(`/blog 先頭: ${short(blogSlugs[0])}`);
  console.log(`注目記事（${heroSlugs.length}本）: ${heroSlugs.map(short).join(" / ")}`);

  // a) /blog の最新1本がトップ（注目 or 最新）に出ている
  if (!topSlugs.has(blogSlugs[0])) {
    failures.push(`a) /blog の最新記事がトップの注目記事にも最新にも無い: ${short(blogSlugs[0])}`);
  }

  // b) 最新 = /blog 日付順 − ヒーロー の先頭8本
  const heroSet = new Set(heroSlugs);
  const expected = blogSlugs.filter((s) => !heroSet.has(s)).slice(0, LATEST_COUNT);
  if (expected.length < LATEST_COUNT) {
    failures.push(`b) /blog 1ページ目からヒーローを除くと ${expected.length} 本しかなく、期待値を作れない`);
  }
  const same =
    latestSlugs.length === expected.length && latestSlugs.every((s, i) => s === expected[i]);
  if (!same) {
    const lines = [];
    const n = Math.max(latestSlugs.length, expected.length);
    for (let i = 0; i < n; i++) {
      const got = latestSlugs[i];
      const exp = expected[i];
      lines.push(`   ${got === exp ? "  " : "≠ "}${i + 1}. トップ: ${got ? short(got) : "(なし)"} / 期待: ${exp ? short(exp) : "(なし)"}`);
    }
    failures.push(`b) 「最新」が /blog の日付順（ヒーロー除く先頭${LATEST_COUNT}本）と一致しない\n${lines.join("\n")}`);
  }

  if (failures.length > 0) {
    failures.forEach((f) => console.error(`NG: ${f}`));
    process.exit(1);
  }

  console.log(`OK: a) /blog の最新記事がトップに出ている（${heroSet.has(blogSlugs[0]) ? "注目記事" : "最新"}）`);
  console.log(`OK: b) 「最新」${latestSlugs.length}本が /blog の日付順（ヒーロー除く）と一致`);
  latestSlugs.forEach((s, i) => console.log(`   ${i + 1}. ${short(s)}`));
  process.exit(0);
}

main().catch((err) => {
  console.error(`NG: 取得に失敗した: ${err.message}`);
  process.exit(1);
});
