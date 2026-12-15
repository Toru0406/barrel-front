import Link from "next/link";
import SectionHeading from "@/components/SectionHeading";
import {
  ENTRANCE_PREP_COPY,
  ENTRANCE_PREP_PATH,
  ENTRANCE_SECTIONS,
  isEntrancePrepTopVisible,
} from "@/lib/entrancePrep";

/**
 * トップページの「高校入学準備」枠（2026-12-15 追加）。設定と期間の判定は lib/entrancePrep.ts。
 *
 * ・冬特集（components/WinterFeature.tsx）とは別枠で、互いに依存しない
 * ・出すのは ENTRANCE_PREP_TOP_START〜ENTRANCE_PREP_TOP_END（日本時間）の間だけ。期間外は何も描画しない。
 *   切り替えに人の作業は要らない（トップは revalidate=300 なので、日付が変わってから最大5分で反映）。
 *   消えるのはこの枠だけで、ハブページ /entrance-prep は残る
 * ・記事は取得しない（ハブページの4つの節へのリンクだけ）。データ取得の失敗でトップが崩れることはない
 * ・見た目は既存の部品（SectionHeading）と冬特集の組み方に合わせ、新しい装飾は足さない
 */
export default function EntrancePrepFeature({ now = new Date() }: { now?: Date }) {
  if (!isEntrancePrepTopVisible(now)) return null;

  return (
    <section aria-label={ENTRANCE_PREP_COPY.short} style={{ borderBottom: "1px solid var(--c-line)" }}>
      <div className="mx-auto px-4 py-s-7" style={{ maxWidth: 1240 }}>
        <SectionHeading
          title={ENTRANCE_PREP_COPY.title}
          allHref={ENTRANCE_PREP_PATH}
          allLabel="準備の全体を見る →"
        />
        <p
          className="-mt-s-3 mb-s-5"
          style={{
            fontFamily: "var(--f-body)",
            fontSize: "var(--t-sm)",
            color: "var(--c-ink-muted)",
            lineHeight: 1.7,
            maxWidth: 760,
          }}
        >
          {ENTRANCE_PREP_COPY.lead}
        </p>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-s-6">
          {ENTRANCE_SECTIONS.map((s, i) => (
            <li key={s.id} style={{ borderBottom: "1px solid var(--c-line)" }}>
              <Link
                href={`${ENTRANCE_PREP_PATH}#${s.id}`}
                className="flex gap-s-3 items-baseline py-s-3 min-h-[44px] transition-opacity hover:opacity-75"
              >
                <span
                  aria-hidden="true"
                  className="flex-shrink-0"
                  style={{
                    fontFamily: "var(--f-utility)",
                    fontSize: "var(--t-lg)",
                    fontWeight: 500,
                    color: "var(--c-ink-muted)",
                  }}
                >
                  {i + 1}
                </span>
                <span
                  style={{
                    fontFamily: "var(--f-display)",
                    fontSize: "var(--t-base)",
                    fontWeight: 700,
                    letterSpacing: "0.02em",
                    color: "var(--c-ink)",
                    lineHeight: 1.5,
                  }}
                >
                  {s.title}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
