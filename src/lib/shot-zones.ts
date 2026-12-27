import { shotZoneLabels } from "./labels";

export type CourtShot = {
  id: number;
  made: boolean;
  points: number;
  x: number;
  y: number;
  zone: string;
  shotType?: string;
};

export const zoneColors: Record<string, string> = {
  LEFT_CORNER_THREE: "#f97316",
  RIGHT_CORNER_THREE: "#f97316",
  TOP_THREE: "#38bdf8",
  LEFT_WING_THREE: "#22c55e",
  RIGHT_WING_THREE: "#22c55e",
  LEFT_MID_RANGE: "#eab308",
  RIGHT_MID_RANGE: "#eab308",
  FREE_THROW_AREA: "#a78bfa",
  AT_RIM: "#ef4444"
};

export function classifyShotZone(x: number, y: number): string {
  const clampedX = Math.max(0, Math.min(100, x));
  const clampedY = Math.max(0, Math.min(100, y));
  const dx = clampedX - 50;
  const dy = clampedY - 11;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (clampedY <= 24 && Math.abs(dx) <= 14) return "AT_RIM";
  if (clampedY >= 47 && clampedY <= 66 && Math.abs(dx) <= 16) return "FREE_THROW_AREA";

  const isThree = distance > 42 || (clampedY < 30 && Math.abs(dx) > 36);
  if (isThree) {
    if (clampedY <= 38 && clampedX < 19) return "LEFT_CORNER_THREE";
    if (clampedY <= 38 && clampedX > 81) return "RIGHT_CORNER_THREE";
    if (clampedY >= 61 && Math.abs(dx) <= 24) return "TOP_THREE";
    return clampedX < 50 ? "LEFT_WING_THREE" : "RIGHT_WING_THREE";
  }

  return clampedX < 50 ? "LEFT_MID_RANGE" : "RIGHT_MID_RANGE";
}

export function zoneLabel(zone: string) {
  return shotZoneLabels[zone] ?? zone;
}

export function isThreeZone(zone: string) {
  return zone.includes("THREE");
}

export function isMidRangeZone(zone: string) {
  return zone.includes("MID_RANGE") || zone === "FREE_THROW_AREA";
}

export function isRightZone(zone: string) {
  return zone.startsWith("RIGHT");
}

export function isLeftZone(zone: string) {
  return zone.startsWith("LEFT");
}
