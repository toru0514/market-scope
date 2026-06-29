'use client';

import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ZAxis,
} from 'recharts';
import { MsProduct } from '@/lib/types';

interface Point {
  price: number;
  review_count: number;
  title: string;
}

export default function PriceReviewChart({ products }: { products: MsProduct[] }) {
  const data: Point[] = products
    .filter((p) => p.price != null && p.review_count != null)
    .map((p) => ({
      price: p.price as number,
      review_count: p.review_count as number,
      title: p.title,
    }));

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">価格 × レビュー数 散布図</h2>
      {data.length === 0 ? (
        <p className="text-sm text-gray-400">価格・レビューデータが揃った商品がありません</p>
      ) : (
        <ResponsiveContainer width="100%" height={320}>
          <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="price"
              name="価格"
              unit="円"
              tick={{ fontSize: 12 }}
              label={{ value: '価格(円)', position: 'insideBottom', offset: -10, fontSize: 12 }}
            />
            <YAxis
              type="number"
              dataKey="review_count"
              name="レビュー数"
              tick={{ fontSize: 12 }}
              label={{ value: 'レビュー数', angle: -90, position: 'insideLeft', fontSize: 12 }}
            />
            <ZAxis range={[60, 60]} />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as Point;
                return (
                  <div className="rounded border border-gray-200 bg-white p-2 text-xs shadow">
                    <div className="max-w-[200px] truncate font-medium">{p.title}</div>
                    <div>¥{p.price.toLocaleString()}</div>
                    <div>レビュー {p.review_count}件</div>
                  </div>
                );
              }}
            />
            <Scatter data={data} fill="#059669" fillOpacity={0.6} />
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
