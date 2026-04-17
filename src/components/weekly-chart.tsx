"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

export type WeeklyPoint = {
  week: string; // pretty label
  value: number;
  teamAvg?: number;
  teamTop?: number;
};

export function WeeklyChart({
  data,
  label,
}: {
  data: WeeklyPoint[];
  label: string;
}) {
  return (
    <div className="h-64 w-full rounded-xl border border-border/60 bg-card p-4">
      <div className="mb-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </div>
      <ResponsiveContainer width="100%" height="90%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#262422" strokeDasharray="3 3" />
          <XAxis dataKey="week" stroke="#8a8580" fontSize={11} />
          <YAxis stroke="#8a8580" fontSize={11} />
          <Tooltip
            contentStyle={{
              background: "#17130f",
              border: "1px solid #2a2622",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "#f5f1e6" }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Line
            type="monotone"
            dataKey="value"
            name="Tú"
            stroke="#5eead4"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          {data.some((d) => d.teamAvg !== undefined) ? (
            <Line
              type="monotone"
              dataKey="teamAvg"
              name="Promedio equipo"
              stroke="#fbbf24"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              dot={false}
            />
          ) : null}
          {data.some((d) => d.teamTop !== undefined) ? (
            <Line
              type="monotone"
              dataKey="teamTop"
              name="Top 20%"
              stroke="#f5f1e6"
              strokeDasharray="2 4"
              strokeWidth={1.5}
              dot={false}
            />
          ) : null}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
