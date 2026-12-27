"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

type TrendPoint = {
  label: string;
  total: number;
  three: number;
  mid: number;
  rim: number;
};

type BodyStatePoint = {
  label: string;
  attempts: number;
  percent: number;
};

type ComparePoint = {
  name: string;
  percent: number;
  attempts: number;
};

export function ShootingCharts({
  trend,
  bodyStates,
  sideCompare,
  venueCompare
}: {
  trend: TrendPoint[];
  bodyStates: BodyStatePoint[];
  sideCompare: ComparePoint[];
  venueCompare: ComparePoint[];
}) {
  const tooltipStyle = { background: "#0f172a", border: "1px solid rgba(255,255,255,.12)", borderRadius: 8, color: "#fff" };

  return (
    <div className="grid gap-4">
      <section className="panel">
        <div className="section-title">
          <span>趋势</span>
          <h2>命中率走势</h2>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend}>
              <CartesianGrid stroke="rgba(255,255,255,.08)" />
              <XAxis dataKey="label" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
              <Legend />
              <Line type="monotone" dataKey="total" name="总命中率" stroke="#fb923c" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="three" name="三分" stroke="#38bdf8" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="mid" name="中距离" stroke="#eab308" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="rim" name="篮下" stroke="#22c55e" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="panel">
          <div className="section-title">
            <span>左右</span>
            <h2>左侧与右侧</h2>
          </div>
          <div className="chart-box small">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sideCompare}>
                <CartesianGrid stroke="rgba(255,255,255,.08)" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => (name === "percent" ? `${value}%` : value)} />
                <Bar dataKey="percent" name="命中率" fill="#fb923c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="section-title">
            <span>场地</span>
            <h2>室内与室外</h2>
          </div>
          <div className="chart-box small">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={venueCompare}>
                <CartesianGrid stroke="rgba(255,255,255,.08)" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => (name === "percent" ? `${value}%` : value)} />
                <Bar dataKey="percent" name="命中率" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="section-title">
            <span>身体</span>
            <h2>不同状态</h2>
          </div>
          <div className="chart-box small">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bodyStates}>
                <CartesianGrid stroke="rgba(255,255,255,.08)" />
                <XAxis dataKey="label" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => (name === "percent" ? `${value}%` : value)} />
                <Bar dataKey="percent" name="命中率" fill="#a78bfa" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
