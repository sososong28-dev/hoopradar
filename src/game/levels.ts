import type { BlockerType, LevelConfig, TileType } from "./types";
import { validateLevels } from "./levelValidation";

const tileSets: TileType[][] = [
  ["heart", "moon", "key", "feather", "shell"],
  ["heart", "moon", "key", "feather", "shell", "letter"],
  ["heart", "moon", "key", "feather", "shell", "letter", "drop"],
];

const chapterNames = ["初见", "靠近", "边界"];

const chapterIntros = [
  "把心动收集起来，先熟悉这张棋盘。",
  "有些误会需要一点一点解开。",
  "靠近也需要路径，边界之间留一点光。",
];

function blockerForLevel(index: number): LevelConfig["blockers"] {
  if (index < 11) return [];
  const blockers: NonNullable<LevelConfig["blockers"]> = [];
  const types: BlockerType[] = ["misunderstandingCloud", "silentLock", "emotionKnot"];
  const count = Math.min(10, 3 + Math.floor((index - 10) / 2));
  for (let i = 0; i < count; i += 1) {
    blockers.push({
      row: (i * 2 + index) % 8,
      col: (i * 3 + index) % 8,
      type: types[(i + index) % types.length],
      hp: types[(i + index) % types.length] === "emotionKnot" ? 2 : 1,
    });
  }
  if (index >= 21) {
    blockers.push({ row: 3, col: 3, type: "boundaryWall", hp: 1 });
    blockers.push({ row: 4, col: 4, type: "boundaryWall", hp: 1 });
  }
  return blockers;
}

function countBlockers(blockers: LevelConfig["blockers"], type: BlockerType) {
  return (blockers ?? []).filter((blocker) => blocker.type === type).length;
}

function goalsForLevel(index: number, set: TileType[], blockers: LevelConfig["blockers"]): LevelConfig["goals"] {
  if (index >= 21) {
    return [
      { type: "connectPair", tile: "key", target: 2 + Math.floor((index - 21) / 3) },
      { type: "lightPath", target: 6 + ((index - 21) % 5) * 2 },
      { type: "collect", tile: set[index % set.length], target: 10 + (index % 4) * 3 },
    ];
  }

  if (index >= 11) {
    const misunderstandingTarget = Math.max(1, Math.min(1 + (index % 3), countBlockers(blockers, "misunderstandingCloud")));
    return [
      { type: "clearBlocker", blocker: "misunderstandingCloud", target: misunderstandingTarget },
      { type: "collect", tile: set[index % set.length], target: 14 + (index % 5) * 2 },
    ];
  }

  return [
    { type: "collect", tile: set[index % set.length], target: 12 + index * 2 },
    ...(index > 5 ? [{ type: "score" as const, target: 6000 + index * 900 }] : []),
  ];
}

export const levels: LevelConfig[] = Array.from({ length: 30 }, (_, i) => {
  const index = i + 1;
  const chapter = Math.floor(i / 10);
  const set = tileSets[Math.min(tileSets.length - 1, chapter)];
  const blockers = blockerForLevel(index);
  return {
    id: `level-${String(index).padStart(3, "0")}`,
    chapterId: `chapter-${String(chapter + 1).padStart(2, "0")}`,
    index,
    name: index === 1 ? "第一次靠近" : index === 11 ? "把误会解开" : index === 21 ? "边界之间" : `第 ${index} 关`,
    chapterName: chapterNames[chapter],
    introText: chapterIntros[chapter],
    rows: 8,
    cols: 8,
    moves: Math.max(16, 22 + chapter * 3 - Math.floor(index / 5)),
    tileSet: set,
    goals: goalsForLevel(index, set, blockers),
    blockers,
    storyFragment: index % 10 === 0 ? `${chapterNames[chapter]}完成：信任不是一下子发生的。` : undefined,
  };
});

export function getLevel(index: number) {
  return levels[Math.max(0, Math.min(levels.length - 1, index - 1))];
}

export const levelValidationIssues = validateLevels(levels);
