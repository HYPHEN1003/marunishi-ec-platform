import { createClient } from "@/lib/supabase/server";
import type { ProductWithCategory } from "@/types/price-monitor";
import { ProductsTable } from "./_components/products-table";

type LevelKey = "urgent" | "watch" | "good" | "no_data";

export default async function ProductsPage() {
  const supabase = await createClient();
  const { data: rawData, error } = await supabase
    .from("products")
    .select("*, category:categories(name)")
    .order("internal_sku");

  // categories JOIN 結果を category_name フィールドに正規化
  const products: ProductWithCategory[] = (rawData ?? []).map((p) => ({
    ...p,
    category_name: (p.category as { name: string } | null)?.name ?? null,
  }));

  // 両モール方式: yahoo/rakuten の level を独立集計（1商品が両モール対象になりうる）
  function emptyCount() { return { total: 0, yahoo: 0, rakuten: 0 }; }
  const stats: Record<LevelKey, { total: number; yahoo: number; rakuten: number }> = {
    urgent: emptyCount(), watch: emptyCount(), good: emptyCount(), no_data: emptyCount(),
  };
  function normalize(raw: string | null | undefined): LevelKey {
    const v = raw === "recommend" || raw === "monitor" ? "watch" : raw;
    return v === "urgent" || v === "watch" || v === "good" ? v : "no_data";
  }
  for (const p of products) {
    const lvY = normalize(p.last_suggestion_level_yahoo);
    const lvR = normalize(p.last_suggestion_level_rakuten);
    // 総合 level: より深刻なほうを代表値とする（urgent > watch > good > no_data）
    const priority: Record<LevelKey, number> = { urgent: 3, watch: 2, good: 1, no_data: 0 };
    const lv = priority[lvY] >= priority[lvR] ? lvY : lvR;
    stats[lv].total++;
    if (p.last_suggestion_level_yahoo != null) stats[lvY].yahoo++;
    if (p.last_suggestion_level_rakuten != null) stats[lvR].rakuten++;
  }

  const yahooCount = products.filter((p) => p.last_suggestion_level_yahoo != null).length;
  const rakutenCount = products.filter((p) => p.last_suggestion_level_rakuten != null).length;
  const otherCount = products.filter(
    (p) => p.last_suggestion_level_yahoo == null && p.last_suggestion_level_rakuten == null
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">商品リスト</h2>
        <p className="text-sm text-muted-foreground">
          価格監視中の自社商品マスタ（{products.length}件）
        </p>
      </div>

      {/* 集計サマリー（モール別内訳付き） */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="🔴 対応推奨" stat={stats.urgent}  sub="競合より10%以上高い" />
        <SummaryCard label="🟠 経過観察" stat={stats.watch}   sub="競合より0〜10%高い" />
        <SummaryCard label="🟢 良好"     stat={stats.good}    sub="競合と同等または安い" />
        <SummaryCard label="⚪ データなし" stat={stats.no_data} sub="競合データ未取得" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SmallStat label="Yahoo監視中" value={yahooCount} />
        <SmallStat label="楽天監視中" value={rakutenCount} />
        {otherCount > 0 && <SmallStat label="未監視" value={otherCount} />}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          DB 読込エラー: {error.message}
        </div>
      )}

      <ProductsTable products={products} />
    </div>
  );
}

function SummaryCard({
  label,
  stat,
  sub,
}: {
  label: string;
  stat: { total: number; yahoo: number; rakuten: number };
  sub: string;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">
        {stat.total}<span className="ml-1 text-sm font-normal text-muted-foreground">件</span>
      </p>
      <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
        <div>Yahoo: <span className="font-semibold tabular-nums">{stat.yahoo}件</span></div>
        <div>楽天: <span className="font-semibold tabular-nums">{stat.rakuten}件</span></div>
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground">{sub}</p>
    </div>
  );
}

function SmallStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border bg-background px-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}: </span>
      <span className="font-semibold tabular-nums">{value}件</span>
    </div>
  );
}
