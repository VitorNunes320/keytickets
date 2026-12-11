import { Suspense } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  CartesianGrid
} from 'recharts';

export interface TicketsChartProps {
  data: { date: string; count: number }[];
  height?: number | string;
}

export function TicketsChart({ data, height = 420 }: TicketsChartProps) {
  if (!data.length) {
    return <div className="text-sm text-muted-foreground">Sem dados.</div>;
  }
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 24, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted/40" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip
              wrapperClassName="text-xs"
              formatter={(value: number) => [value, 'Tickets']}
              labelFormatter={(label: string) => `Dia ${label}`}
            />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6,6,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TicketsChartFallback() {
  return <div className="text-sm text-muted-foreground">Carregando gráfico...</div>;
}