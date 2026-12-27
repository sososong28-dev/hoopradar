import { bodyStateLabels, pct, shotZoneLabels } from "./labels";
import { isLeftZone, isMidRangeZone, isRightZone, isThreeZone } from "./shot-zones";

export type ShotForAnalytics = {
  made: boolean;
  points: number;
  zone: string;
  createdAt?: Date;
  trainingSession?: {
    date: Date;
    venueType: string;
    bodyState: string;
  };
};

export type ZoneStat = {
  zone: string;
  label: string;
  attempts: number;
  made: number;
  percent: number;
};

export type TrendPoint = {
  label: string;
  total: number;
  three: number;
  mid: number;
  rim: number;
};

function statFor(shots: ShotForAnalytics[]) {
  const attempts = shots.length;
  const made = shots.filter((shot) => shot.made).length;
  return { attempts, made, percent: pct(made, attempts) };
}

export function getZoneStats(shots: ShotForAnalytics[]): ZoneStat[] {
  const map = new Map<string, { attempts: number; made: number }>();
  for (const shot of shots) {
    const row = map.get(shot.zone) ?? { attempts: 0, made: 0 };
    row.attempts += 1;
    if (shot.made) row.made += 1;
    map.set(shot.zone, row);
  }

  return Object.entries(shotZoneLabels)
    .map(([zone, label]) => {
      const row = map.get(zone) ?? { attempts: 0, made: 0 };
      return { zone, label, attempts: row.attempts, made: row.made, percent: pct(row.made, row.attempts) };
    })
    .sort((a, b) => b.attempts - a.attempts);
}

export function getShotSummary(shots: ShotForAnalytics[]) {
  const total = statFor(shots);
  const threes = statFor(shots.filter((shot) => shot.points === 3 || isThreeZone(shot.zone)));
  const mid = statFor(shots.filter((shot) => isMidRangeZone(shot.zone)));
  const rim = statFor(shots.filter((shot) => shot.zone === "AT_RIM"));
  const left = statFor(shots.filter((shot) => isLeftZone(shot.zone)));
  const right = statFor(shots.filter((shot) => isRightZone(shot.zone)));
  const indoor = statFor(shots.filter((shot) => shot.trainingSession?.venueType === "INDOOR"));
  const outdoor = statFor(shots.filter((shot) => shot.trainingSession?.venueType === "OUTDOOR"));
  const zones = getZoneStats(shots).filter((zone) => zone.attempts > 0);
  const strongest = [...zones].filter((zone) => zone.attempts >= 5).sort((a, b) => b.percent - a.percent || b.attempts - a.attempts)[0] ?? zones[0];
  const weakest = [...zones].filter((zone) => zone.attempts >= 5).sort((a, b) => a.percent - b.percent || b.attempts - a.attempts)[0] ?? zones.at(-1);

  return {
    total,
    threes,
    mid,
    rim,
    left,
    right,
    indoor,
    outdoor,
    zones,
    strongest,
    weakest
  };
}

export function getTrend(shots: ShotForAnalytics[]): TrendPoint[] {
  const byDate = new Map<string, ShotForAnalytics[]>();
  for (const shot of shots) {
    const date = shot.trainingSession?.date ?? shot.createdAt ?? new Date();
    const key = date.toISOString().slice(5, 10);
    byDate.set(key, [...(byDate.get(key) ?? []), shot]);
  }

  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, rows]) => ({
      label,
      total: statFor(rows).percent,
      three: statFor(rows.filter((shot) => shot.points === 3 || isThreeZone(shot.zone))).percent,
      mid: statFor(rows.filter((shot) => isMidRangeZone(shot.zone))).percent,
      rim: statFor(rows.filter((shot) => shot.zone === "AT_RIM")).percent
    }));
}

export function getBodyStateStats(shots: ShotForAnalytics[]) {
  return Object.entries(bodyStateLabels).map(([state, label]) => {
    const row = statFor(shots.filter((shot) => shot.trainingSession?.bodyState === state));
    return { state, label, ...row };
  });
}

export function generateAdvice(shots: ShotForAnalytics[]) {
  const summary = getShotSummary(shots);
  const advice: { title: string; body: string; severity: "INFO" | "FOCUS" | "WARNING"; zone?: string }[] = [];

  for (const zone of summary.zones) {
    if (zone.attempts >= 20 && zone.percent < 30) {
      advice.push({
        title: `${zone.label}需要专项训练`,
        body: `${zone.label}已经出手 ${zone.attempts} 次，命中率只有 ${zone.percent.toFixed(1)}%。下一次训练先做低强度定点，再加入一运急停。`,
        severity: "WARNING",
        zone: zone.zone
      });
    }
  }

  if (summary.threes.attempts >= 10 && summary.mid.attempts >= 10 && summary.mid.percent - summary.threes.percent >= 15) {
    advice.push({
      title: "先加强定点三分",
      body: `三分命中率 ${summary.threes.percent.toFixed(1)}%，比中距离低 ${Math.round(summary.mid.percent - summary.threes.percent)} 个百分点。先练固定脚步和接球即投。`,
      severity: "FOCUS"
    });
  }

  if (summary.left.attempts >= 10 && summary.right.attempts >= 10 && summary.left.percent - summary.right.percent >= 12) {
    advice.push({
      title: "右侧脚步和出手需要加量",
      body: `右侧命中率 ${summary.right.percent.toFixed(1)}%，明显低于左侧 ${summary.left.percent.toFixed(1)}%。建议右侧 45 度三分和右侧中距离各做 5 组。`,
      severity: "FOCUS"
    });
  }

  const normal = statFor(shots.filter((shot) => shot.trainingSession?.bodyState === "NORMAL"));
  const tired = statFor(shots.filter((shot) => shot.trainingSession?.bodyState === "TIRED"));
  if (normal.attempts >= 10 && tired.attempts >= 10 && normal.percent - tired.percent >= 12) {
    advice.push({
      title: "增加体能后的投篮训练",
      body: `疲劳状态命中率 ${tired.percent.toFixed(1)}%，比正常状态低 ${Math.round(normal.percent - tired.percent)} 个百分点。建议折返跑后马上做罚球和定点三分。`,
      severity: "WARNING"
    });
  }

  if (!advice.length) {
    advice.push({
      title: "保持记录密度",
      body: "当前数据没有明显短板。继续保持每次训练记录 20 次以上投篮，样本变大后建议会更稳定。",
      severity: "INFO"
    });
  }

  return advice;
}

export function monthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return { start, end };
}
