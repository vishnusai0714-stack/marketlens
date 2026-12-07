import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CatalogItem } from '../../lib/types';

interface IndustryChartProps {
  data: CatalogItem[];
}

function chartData(rows: CatalogItem[]): CatalogItem[] {
  if (rows.length <= 6) return rows;

  const top = rows.slice(0, 5);
  const rest = rows.slice(5);
  const otherCount = rest.reduce((total, row) => total + row.count, 0);

  return [
    ...top,
    { id: 'other', name: 'Other industries', count: otherCount },
  ];
}

export function IndustryChart({ data }: IndustryChartProps) {
  const rows = chartData(data);
  const height = Math.max(240, rows.length * 46);

  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 20, bottom: 0, left: 0 }}
          barCategoryGap={14}
        >
          <CartesianGrid horizontal={false} stroke="#262626" strokeDasharray="2 4" />
          <XAxis
            type="number"
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#666666', fontSize: 10, fontFamily: 'JetBrains Mono Variable' }}
            tickMargin={8}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={150}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#cccccc', fontSize: 11 }}
            tickFormatter={(value: string) => (value.length > 22 ? `${value.slice(0, 21)}…` : value)}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
            contentStyle={{
              background: '#0d0d0d',
              border: '1px solid #3a3a3a',
              borderRadius: 0,
              padding: '10px 12px',
              fontSize: 11,
              color: '#ffffff',
            }}
            labelStyle={{ color: '#999999', marginBottom: 4 }}
            itemStyle={{ color: '#ffffff' }}
            formatter={(value) => [`${String(value)} competitors`, 'Tracked']}
          />
          <Bar
            dataKey="count"
            fill="#ffffff"
            radius={[0, 0, 0, 0]}
            barSize={10}
            animationDuration={700}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
