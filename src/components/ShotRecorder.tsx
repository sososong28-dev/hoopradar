"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Target, X } from "lucide-react";
import { shotTypeLabels, shotZoneLabels } from "@/lib/labels";
import { classifyShotZone, type CourtShot, zoneColors } from "@/lib/shot-zones";

type ShotRecorderProps = {
  sessionId: number;
  shots: CourtShot[];
  editable?: boolean;
};

type PendingShot = {
  x: number;
  y: number;
  zone: string;
};

function zoneStats(shots: CourtShot[]) {
  const stats = new Map<string, { attempts: number; made: number }>();
  for (const shot of shots) {
    const row = stats.get(shot.zone) ?? { attempts: 0, made: 0 };
    row.attempts += 1;
    if (shot.made) row.made += 1;
    stats.set(shot.zone, row);
  }
  return stats;
}

function heatOpacity(attempts: number, percent: number) {
  if (!attempts) return 0.05;
  const volume = Math.min(0.22, attempts * 0.018);
  return 0.08 + volume + (percent >= 55 ? 0.08 : 0);
}

export function ShotRecorder({ sessionId, shots, editable = true }: ShotRecorderProps) {
  const router = useRouter();
  const [pending, setPending] = useState<PendingShot | null>(null);
  const [made, setMade] = useState("true");
  const [points, setPoints] = useState("2");
  const [shotType, setShotType] = useState("SPOT_UP");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const stats = useMemo(() => zoneStats(shots), [shots]);

  function handleCourtClick(event: React.MouseEvent<SVGSVGElement>) {
    if (!editable) return;
    const svg = event.currentTarget;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const transformed = point.matrixTransform(svg.getScreenCTM()?.inverse());
    const x = Math.max(0, Math.min(100, transformed.x));
    const y = Math.max(0, Math.min(100, transformed.y));
    const zone = classifyShotZone(x, y);
    setPending({ x, y, zone });
    setPoints(zone.includes("THREE") ? "3" : "2");
    setMade("true");
    setShotType(zone === "AT_RIM" ? "LAYUP" : "SPOT_UP");
    setNote("");
  }

  async function submitShot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) return;
    setSaving(true);
    await fetch("/api/shot-attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trainingSessionId: sessionId,
        x: pending.x,
        y: pending.y,
        zone: pending.zone,
        made: made === "true",
        points: Number(points),
        shotType,
        note
      })
    });
    setSaving(false);
    setPending(null);
    router.refresh();
  }

  return (
    <div className="grid gap-3">
      <div className="court-shell">
        <svg className="court-svg" viewBox="0 0 100 100" role="img" aria-label="篮球半场投篮热区" onClick={handleCourtClick}>
          <rect x="1" y="1" width="98" height="98" rx="2" className="court-bg" />
          <line x1="0" y1="98" x2="100" y2="98" className="court-line" />
          <line x1="5" y1="5" x2="5" y2="98" className="court-line faint" />
          <line x1="95" y1="5" x2="95" y2="98" className="court-line faint" />
          <rect x="35" y="5" width="30" height="38" className="court-line no-fill" />
          <rect x="41" y="5" width="18" height="21" className="court-line no-fill" />
          <circle cx="50" cy="47" r="13" className="court-line no-fill" />
          <path d="M 8 32 L 8 5 M 92 32 L 92 5 M 8 32 C 18 82, 82 82, 92 32" className="court-line no-fill" />
          <circle cx="50" cy="11" r="2.2" className="rim" />
          <path d="M 43 7 L 57 7" className="backboard" />

          {Object.entries(shotZoneLabels).map(([zone, label]) => {
            const row = stats.get(zone) ?? { attempts: 0, made: 0 };
            const percent = row.attempts ? row.made / row.attempts : 0;
            const opacity = heatOpacity(row.attempts, percent * 100);
            const color = zoneColors[zone];
            const positions: Record<string, [number, number, number, number]> = {
              LEFT_CORNER_THREE: [15, 24, 20, 18],
              RIGHT_CORNER_THREE: [85, 24, 20, 18],
              TOP_THREE: [50, 73, 34, 19],
              LEFT_WING_THREE: [28, 61, 28, 18],
              RIGHT_WING_THREE: [72, 61, 28, 18],
              LEFT_MID_RANGE: [32, 42, 27, 17],
              RIGHT_MID_RANGE: [68, 42, 27, 17],
              FREE_THROW_AREA: [50, 53, 24, 18],
              AT_RIM: [50, 19, 24, 18]
            };
            const [cx, cy, rx, ry] = positions[zone];
            return (
              <g key={zone}>
                <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={color} opacity={opacity} />
                {row.attempts > 0 ? (
                  <text x={cx} y={cy + 1} textAnchor="middle" className="zone-label">
                    {Math.round(percent * 100)}%
                  </text>
                ) : null}
                <title>{label}</title>
              </g>
            );
          })}

          {shots.map((shot) => (
            <g key={shot.id}>
              <circle cx={shot.x} cy={shot.y} r="1.8" className={shot.made ? "shot-dot made" : "shot-dot missed"} />
              {shot.made ? (
                <Check x={shot.x - 1.25} y={shot.y - 1.25} width="2.5" height="2.5" className="shot-icon" />
              ) : (
                <X x={shot.x - 1.25} y={shot.y - 1.25} width="2.5" height="2.5" className="shot-icon missed" />
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 sm:grid-cols-3">
        {Object.entries(shotZoneLabels).map(([zone, label]) => {
          const row = stats.get(zone);
          return (
            <div key={zone} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: zoneColors[zone] }} />
              <span>{label}{row ? ` ${row.made}/${row.attempts}` : ""}</span>
            </div>
          );
        })}
      </div>

      {pending ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/70 p-3 sm:place-items-center">
          <form onSubmit={submitShot} className="w-full max-w-md rounded-lg border border-white/10 bg-slate-950 p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-orange-300">记录投篮</p>
                <h3 className="text-xl font-black text-white">{shotZoneLabels[pending.zone]}</h3>
              </div>
              <Target className="text-orange-300" />
            </div>
            <div className="grid gap-3">
              <label className="field">
                <span>结果</span>
                <select value={made} onChange={(event) => setMade(event.target.value)}>
                  <option value="true">命中</option>
                  <option value="false">未中</option>
                </select>
              </label>
              <label className="field">
                <span>分值</span>
                <select value={points} onChange={(event) => setPoints(event.target.value)}>
                  <option value="2">两分</option>
                  <option value="3">三分</option>
                </select>
              </label>
              <label className="field">
                <span>投篮方式</span>
                <select value={shotType} onChange={(event) => setShotType(event.target.value)}>
                  {Object.entries(shotTypeLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>备注</span>
                <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="可选：前沿、偏左、疲劳后出手等" />
              </label>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="btn-secondary" type="button" onClick={() => setPending(null)}>取消</button>
              <button className="btn-primary" type="submit" disabled={saving}>{saving ? "保存中" : "保存投篮"}</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
