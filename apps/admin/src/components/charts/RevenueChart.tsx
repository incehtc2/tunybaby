'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface Point {
  label: string;
  value: number;
  display: string;
}

/** Günlük satış alanı grafiği. Renkler tema değişkenlerinden; ekran okuyucu için tablo alternatifi sayfada. */
export function RevenueChart({ data, label }: { data: Point[]; label: string }) {
  return (
    <div role="img" aria-label={label} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--tb-primary)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--tb-primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--tb-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: 'var(--tb-text-secondary)', fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--tb-border)' }}
            minTickGap={16}
          />
          <YAxis
            width={56}
            tick={{ fill: 'var(--tb-text-secondary)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) =>
              v >= 100000 ? `${Math.round(v / 100000)}B` : String(Math.round(v / 100))
            }
          />
          <Tooltip
            contentStyle={{
              background: 'var(--tb-surface-raised)',
              border: '1px solid var(--tb-border)',
              borderRadius: 8,
              color: 'var(--tb-text-primary)',
            }}
            formatter={(_v, _n, item) => [(item.payload as Point).display, '']}
            separator=""
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--tb-accent)"
            strokeWidth={2}
            fill="url(#rev)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
