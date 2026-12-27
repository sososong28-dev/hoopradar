import type { ReactNode } from "react";

type MetricCardProps = {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "orange" | "green" | "blue" | "red" | "purple";
};

const tones = {
  orange: "from-orange-500/20 to-orange-500/5 text-orange-200 border-orange-400/30",
  green: "from-emerald-500/20 to-emerald-500/5 text-emerald-200 border-emerald-400/30",
  blue: "from-sky-500/20 to-sky-500/5 text-sky-200 border-sky-400/30",
  red: "from-rose-500/20 to-rose-500/5 text-rose-200 border-rose-400/30",
  purple: "from-violet-500/20 to-violet-500/5 text-violet-200 border-violet-400/30"
};

export function MetricCard({ label, value, hint, tone = "orange" }: MetricCardProps) {
  return (
    <div className={`rounded-lg border bg-gradient-to-br p-4 shadow-sm ${tones[tone]}`}>
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <div className="mt-2 text-2xl font-black text-white">{value}</div>
      {hint ? <p className="mt-2 text-xs leading-5 text-slate-400">{hint}</p> : null}
    </div>
  );
}
