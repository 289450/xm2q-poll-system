"use client";

import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

interface TimeSeriesData {
  time: string;
  count: number;
  cumulative: number;
}

interface PollLineChartProps {
  data: TimeSeriesData[];
}

export default function PollLineChart({ data }: PollLineChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="w-full">
        <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
          <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
          </svg>
          投票趋势
        </h3>
        <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
          暂无投票趋势数据
        </div>
      </div>
    );
  }

  // Shorten time labels
  const displayData = data.map((d) => ({
    ...d,
    label: d.time.split(" ")[1] || d.time,
  }));

  return (
    <div className="w-full">
      <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
        <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
        投票趋势（累计票数）
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart
          data={displayData}
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <defs>
            <linearGradient id="colorCumulative" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            angle={-30}
            textAnchor="end"
            height={60}
          />
          <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              fontSize: "13px",
            }}
            labelFormatter={(label) => `时间: ${label}`}
            formatter={(value: unknown, name: unknown) => [
              `${value} 票`,
              name === "cumulative" ? "累计票数" : name === "count" ? "当期票数" : String(name),
            ]}
          />
          <Area
            type="monotone"
            dataKey="cumulative"
            stroke="#6366f1"
            strokeWidth={2}
            fill="url(#colorCumulative)"
            dot={{ r: 4, fill: "#6366f1" }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="count"
            stroke="#8b5cf6"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex items-center justify-center gap-6 mt-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-primary rounded" />
          累计票数
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-accent rounded border-dashed" style={{ borderTop: "1.5px dashed #8b5cf6", height: 0 }} />
          当期票数
        </span>
      </div>
    </div>
  );
}
