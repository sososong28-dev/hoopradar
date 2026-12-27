import type { SavedProgress } from "./types";

const storageKey = "match-link-game-progress-v1";
const saveVersion = 1;

export const defaultProgress: SavedProgress = {
  version: saveVersion,
  unlockedLevel: 1,
  starsByLevel: {},
  coins: 0,
  completedStories: [],
};

export function loadProgress(): SavedProgress {
  if (typeof window === "undefined") return defaultProgress;
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return defaultProgress;
  try {
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return defaultProgress;
  }
}

export function saveProgress(progress: SavedProgress) {
  window.localStorage.setItem(storageKey, JSON.stringify(normalizeProgress(progress)));
}

function normalizeProgress(value: unknown): SavedProgress {
  if (!value || typeof value !== "object") return defaultProgress;
  const raw = value as Partial<SavedProgress>;
  return {
    version: saveVersion,
    unlockedLevel: clampInteger(raw.unlockedLevel, 1, 30, defaultProgress.unlockedLevel),
    starsByLevel: normalizeStars(raw.starsByLevel),
    coins: clampInteger(raw.coins, 0, 999999, defaultProgress.coins),
    completedStories: Array.isArray(raw.completedStories) ? raw.completedStories.filter((item): item is string => typeof item === "string") : [],
  };
}

function normalizeStars(value: unknown) {
  if (!value || typeof value !== "object") return {};
  const result: Record<string, number> = {};
  for (const [key, stars] of Object.entries(value)) {
    if (typeof key === "string") result[key] = clampInteger(stars, 0, 3, 0);
  }
  return result;
}

function clampInteger(value: unknown, min: number, max: number, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}
