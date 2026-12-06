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
          <defs>
            <linearGradient id="industryBar" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#12a487" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#4fe3c1" stopOpacity={1} />
            </linearGradient>
          </defs>
          <CartesianGrid horizontal={false} stroke="#1b2836" strokeDasharray="3 6" />
          <XAxis
            type="number"
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#8394a8', fontSize: 10 }}
            tickMargin={8}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={150}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#b7c4d4', fontSize: 11 }}
            tickFormatter={(value: string) => (value.length > 22 ? `${value.slice(0, 21)}…` : value)}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.03)' }}
            contentStyle={{
              background: '#0e1722',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 12,
              boxShadow: '0 20px 50px -20px rgba(0,0,0,0.9)',
            }}
            labelStyle={{ color: '#eaf0f7', fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ color: '#8df5d8' }}
            formatter={(value) => [`${String(value)} competitors`, 'Tracked']}
          />
          <Bar
            dataKey="count"
            fill="url(#industryBar)"
            radius={[0, 6, 6, 0]}
            barSize={16}
            animationDuration={700}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
