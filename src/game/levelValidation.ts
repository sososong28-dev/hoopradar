import type { LevelConfig } from "./types";

export type LevelValidationIssue = {
  levelId: string;
  message: string;
};

export function validateLevel(level: LevelConfig): LevelValidationIssue[] {
  const issues: LevelValidationIssue[] = [];
  const blockerCounts = new Map<string, number>();

  for (const blocker of level.blockers ?? []) {
    blockerCounts.set(blocker.type, (blockerCounts.get(blocker.type) ?? 0) + 1);
  }

  for (const goal of level.goals) {
    if (goal.type === "clearBlocker" && goal.blocker) {
      const available = blockerCounts.get(goal.blocker) ?? 0;
      if (available < goal.target) {
        issues.push({
          levelId: level.id,
          message: `clearBlocker target ${goal.target} exceeds available ${goal.blocker} blockers ${available}`,
        });
      }
    }

    if (goal.type === "collect" && goal.tile && !level.tileSet.includes(goal.tile)) {
      issues.push({
        levelId: level.id,
        message: `collect target tile ${goal.tile} is not in the tileSet`,
      });
    }

    if (goal.type === "connectPair" && goal.tile && !level.tileSet.includes(goal.tile)) {
      issues.push({
        levelId: level.id,
        message: `connect target tile ${goal.tile} is not in the tileSet`,
      });
    }
  }

  return issues;
}

export function validateLevels(levels: LevelConfig[]) {
  return levels.flatMap(validateLevel);
}

