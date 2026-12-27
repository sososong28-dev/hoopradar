import type {
  BlockerType,
  Board,
  BoardPosition,
  BoosterType,
  Cell,
  GoalProgress,
  LevelConfig,
  MoveResult,
  Tile,
  TileType,
} from "./types";
import type { Rng } from "./rng";
import { createRng } from "./rng";

let tileCounter = 0;

const directions = [
  { row: 1, col: 0 },
  { row: -1, col: 0 },
  { row: 0, col: 1 },
  { row: 0, col: -1 },
];

function makeTile(type: TileType): Tile {
  tileCounter += 1;
  return { id: `${type}-${tileCounter}`, type };
}

function randomTile(tileSet: TileType[], rng: Rng) {
  return makeTile(tileSet[Math.floor(rng() * tileSet.length)]);
}

export function createBoard(level: LevelConfig): Board {
  const rng = createRng(`${level.id}:initial-board`);
  const board: Board = Array.from({ length: level.rows }, () =>
    Array.from({ length: level.cols }, (): Cell => ({ tile: null })),
  );

  for (let row = 0; row < level.rows; row += 1) {
    for (let col = 0; col < level.cols; col += 1) {
      let tile = randomTile(level.tileSet, rng);
      let guard = 0;
      while (wouldCreateOpeningMatch(board, row, col, tile.type) && guard < 30) {
        tile = randomTile(level.tileSet, rng);
        guard += 1;
      }
      board[row][col].tile = tile;
    }
  }

  for (const blocker of level.blockers ?? []) {
    if (board[blocker.row]?.[blocker.col]) {
      board[blocker.row][blocker.col].blocker = { type: blocker.type, hp: blocker.hp };
    }
  }

  return board;
}

function wouldCreateOpeningMatch(board: Board, row: number, col: number, type: TileType) {
  const leftA = board[row]?.[col - 1]?.tile?.type;
  const leftB = board[row]?.[col - 2]?.tile?.type;
  const upA = board[row - 1]?.[col]?.tile?.type;
  const upB = board[row - 2]?.[col]?.tile?.type;
  return (leftA === type && leftB === type) || (upA === type && upB === type);
}

export function goalKey(goal: { type: string; tile?: string; blocker?: string }) {
  return [goal.type, goal.tile ?? goal.blocker ?? "any"].join(":");
}

export function initialGoalProgress(level: LevelConfig): GoalProgress {
  return Object.fromEntries(level.goals.map((goal) => [goalKey(goal), 0]));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) =>
    row.map((cell) => ({
      tile: cell.tile ? { ...cell.tile } : null,
      blocker: cell.blocker ? { ...cell.blocker } : undefined,
      lit: cell.lit,
    })),
  );
}

export function areAdjacent(a: BoardPosition, b: BoardPosition) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function canMoveCell(cell: Cell) {
  return Boolean(cell.tile) && cell.blocker?.type !== "silentLock" && cell.blocker?.type !== "emotionKnot";
}

export function applySwap(board: Board, from: BoardPosition, to: BoardPosition, tileSet: TileType[]): MoveResult | null {
  const rng = createRng(`swap:${from.row}:${from.col}:${to.row}:${to.col}:${boardSignature(board)}`);
  if (!areAdjacent(from, to)) return null;
  const next = cloneBoard(board);
  const a = next[from.row]?.[from.col];
  const b = next[to.row]?.[to.col];
  if (!a || !b || !canMoveCell(a) || !canMoveCell(b)) return null;

  [a.tile, b.tile] = [b.tile, a.tile];
  const firstMatches = findMatches(next);
  if (firstMatches.length === 0) return null;

  return resolveBoard(next, tileSet, rng, firstMatches);
}

type MatchGroup = {
  positions: BoardPosition[];
  tileType: TileType;
  orientation: "horizontal" | "vertical";
};

function findMatches(board: Board): MatchGroup[] {
  const matches: MatchGroup[] = [];
  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  for (let row = 0; row < rows; row += 1) {
    let col = 0;
    while (col < cols) {
      const type = board[row][col].tile?.type;
      let end = col + 1;
      while (type && end < cols && board[row][end].tile?.type === type) end += 1;
      if (type && end - col >= 3) {
        matches.push({
          tileType: type,
          orientation: "horizontal",
          positions: Array.from({ length: end - col }, (_, i) => ({ row, col: col + i })),
        });
      }
      col = end;
    }
  }

  for (let col = 0; col < cols; col += 1) {
    let row = 0;
    while (row < rows) {
      const type = board[row][col].tile?.type;
      let end = row + 1;
      while (type && end < rows && board[end][col].tile?.type === type) end += 1;
      if (type && end - row >= 3) {
        matches.push({
          tileType: type,
          orientation: "vertical",
          positions: Array.from({ length: end - row }, (_, i) => ({ row: row + i, col })),
        });
      }
      row = end;
    }
  }

  return matches;
}

function resolveBoard(board: Board, tileSet: TileType[], rng: Rng, initialMatches?: MatchGroup[]): MoveResult {
  const collected: Partial<Record<TileType, number>> = {};
  const blockersCleared: Partial<Record<BlockerType, number>> = {};
  let scoreDelta = 0;
  let cascades = 0;
  let matches = initialMatches ?? findMatches(board);

  while (matches.length > 0 && cascades < 12) {
    cascades += 1;
    const clearMap = new Map<string, BoardPosition>();
    const boosterCreates = new Map<string, BoosterType>();

    for (const match of matches) {
      scoreDelta += match.positions.length * 120 * cascades;
      if (match.positions.length >= 4) {
        const origin = match.positions[Math.floor(match.positions.length / 2)];
        boosterCreates.set(posKey(origin), match.positions.length >= 5 ? "resonance" : match.orientation === "horizontal" ? "beamHorizontal" : "beamVertical");
      }
      for (const pos of match.positions) clearMap.set(posKey(pos), pos);
      for (const pos of match.positions) damageNeighborBlockers(board, pos, blockersCleared);
    }

    for (const pos of clearMap.values()) {
      const cell = board[pos.row][pos.col];
      if (!cell.tile) continue;
      collected[cell.tile.type] = (collected[cell.tile.type] ?? 0) + 1;
      const booster = boosterCreates.get(posKey(pos));
      cell.tile = booster ? { ...makeTile(cell.tile.type), booster } : null;
    }

    dropTiles(board, tileSet, rng);
    matches = findMatches(board);
  }

  if (!hasValidSwap(board)) {
    shuffleBoard(board, tileSet, rng);
  }

  return { board, scoreDelta, cascades, collected, blockersCleared, litPaths: 0 };
}

function posKey(pos: BoardPosition) {
  return `${pos.row}:${pos.col}`;
}

function damageNeighborBlockers(board: Board, pos: BoardPosition, cleared: Partial<Record<BlockerType, number>>) {
  for (const dir of directions) {
    const row = pos.row + dir.row;
    const col = pos.col + dir.col;
    const blocker = board[row]?.[col]?.blocker;
    if (!blocker || blocker.type === "boundaryWall") continue;
    blocker.hp -= 1;
    if (blocker.hp <= 0) {
      cleared[blocker.type] = (cleared[blocker.type] ?? 0) + 1;
      board[row][col].blocker = undefined;
    }
  }
}

function dropTiles(board: Board, tileSet: TileType[], rng: Rng) {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  for (let col = 0; col < cols; col += 1) {
    const stack: Tile[] = [];
    for (let row = rows - 1; row >= 0; row -= 1) {
      const cell = board[row][col];
      if (cell.blocker?.type === "emotionKnot") continue;
      if (cell.tile) stack.push(cell.tile);
      cell.tile = null;
    }
    for (let row = rows - 1; row >= 0; row -= 1) {
      const locked = board[row][col].blocker?.type === "emotionKnot";
      if (!locked) board[row][col].tile = stack.shift() ?? randomTile(tileSet, rng);
    }
  }
}

export function activateBooster(board: Board, pos: BoardPosition, tileSet: TileType[]): MoveResult | null {
  const rng = createRng(`booster:${pos.row}:${pos.col}:${boardSignature(board)}`);
  const next = cloneBoard(board);
  const tile = next[pos.row]?.[pos.col]?.tile;
  if (!tile?.booster) return null;

  const collected: Partial<Record<TileType, number>> = {};
  const blockersCleared: Partial<Record<BlockerType, number>> = {};
  const targets = boosterTargets(next, pos, tile.booster, tile.type);
  for (const target of targets) {
    const cell = next[target.row]?.[target.col];
    if (!cell?.tile) continue;
    collected[cell.tile.type] = (collected[cell.tile.type] ?? 0) + 1;
    cell.tile = null;
    damageNeighborBlockers(next, target, blockersCleared);
  }

  dropTiles(next, tileSet, rng);
  const resolved = resolveBoard(next, tileSet, rng);
  return {
    board: resolved.board,
    scoreDelta: resolved.scoreDelta + targets.length * 150,
    cascades: resolved.cascades,
    collected: mergeCounts(collected, resolved.collected),
    blockersCleared: mergeCounts(blockersCleared, resolved.blockersCleared),
    litPaths: 0,
  };
}

function boosterTargets(board: Board, pos: BoardPosition, booster: BoosterType, type: TileType) {
  if (booster === "beamHorizontal") return board[pos.row].map((_, col) => ({ row: pos.row, col }));
  if (booster === "beamVertical") return board.map((_, row) => ({ row, col: pos.col }));
  if (booster === "resonance") {
    return board.flatMap((row, rowIndex) => row.map((cell, col) => (cell.tile?.type === type ? { row: rowIndex, col } : null))).filter(Boolean) as BoardPosition[];
  }
  const targets: BoardPosition[] = [];
  for (let row = pos.row - 1; row <= pos.row + 1; row += 1) {
    for (let col = pos.col - 1; col <= pos.col + 1; col += 1) {
      if (board[row]?.[col]) targets.push({ row, col });
    }
  }
  return targets;
}

export function applyLink(board: Board, from: BoardPosition, to: BoardPosition, tileSet: TileType[]): MoveResult | null {
  const rng = createRng(`link:${from.row}:${from.col}:${to.row}:${to.col}:${boardSignature(board)}`);
  const next = cloneBoard(board);
  const a = next[from.row]?.[from.col]?.tile;
  const b = next[to.row]?.[to.col]?.tile;
  if (!a || !b || a.id === b.id || a.type !== b.type) return null;
  const path = findLinkPath(next, from, to);
  if (!path) return null;

  next[from.row][from.col].tile = null;
  next[to.row][to.col].tile = null;
  let litPaths = 0;
  for (const pos of path) {
    if (next[pos.row]?.[pos.col]) {
      next[pos.row][pos.col].lit = true;
      litPaths += 1;
    }
  }

  dropTiles(next, tileSet, rng);
  const resolved = resolveBoard(next, tileSet, rng);
  return {
    board: resolved.board,
    scoreDelta: resolved.scoreDelta + 500 + path.length * 30,
    cascades: resolved.cascades,
    collected: mergeCounts({ [a.type]: 2 }, resolved.collected),
    blockersCleared: resolved.blockersCleared,
    litPaths,
  };
}

function findLinkPath(board: Board, from: BoardPosition, to: BoardPosition): BoardPosition[] | null {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const expandedRows = rows + 2;
  const expandedCols = cols + 2;
  const start = { row: from.row + 1, col: from.col + 1 };
  const end = { row: to.row + 1, col: to.col + 1 };
  const queue = [{ ...start, dir: -1, turns: 0, path: [from] as BoardPosition[] }];
  const seen = new Set<string>();

  while (queue.length) {
    const current = queue.shift()!;
    if (current.row === end.row && current.col === end.col) return [...current.path, to];
    for (let dirIndex = 0; dirIndex < directions.length; dirIndex += 1) {
      const dir = directions[dirIndex];
      const turns = current.dir === -1 || current.dir === dirIndex ? current.turns : current.turns + 1;
      if (turns > 2) continue;
      const row = current.row + dir.row;
      const col = current.col + dir.col;
      if (row < 0 || col < 0 || row >= expandedRows || col >= expandedCols) continue;
      const real = { row: row - 1, col: col - 1 };
      const isEnd = row === end.row && col === end.col;
      if (!isEnd && !isPassable(board, real, rows, cols)) continue;
      const key = `${row}:${col}:${dirIndex}:${turns}`;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({
        row,
        col,
        dir: dirIndex,
        turns,
        path: real.row >= 0 && real.col >= 0 && real.row < rows && real.col < cols ? [...current.path, real] : current.path,
      });
    }
  }
  return null;
}

function isPassable(board: Board, pos: BoardPosition, rows: number, cols: number) {
  if (pos.row < 0 || pos.col < 0 || pos.row >= rows || pos.col >= cols) return true;
  const cell = board[pos.row][pos.col];
  return !cell.tile && cell.blocker?.type !== "boundaryWall";
}

export function hasValidSwap(board: Board) {
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < (board[0]?.length ?? 0); col += 1) {
      for (const dir of directions) {
        const to = { row: row + dir.row, col: col + dir.col };
        if (!board[to.row]?.[to.col]) continue;
        const next = cloneBoard(board);
        const a = next[row][col];
        const b = next[to.row][to.col];
        if (!canMoveCell(a) || !canMoveCell(b)) continue;
        [a.tile, b.tile] = [b.tile, a.tile];
        if (findMatches(next).length > 0) return true;
      }
    }
  }
  return false;
}

function shuffleBoard(board: Board, tileSet: TileType[], rng: Rng) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    for (const row of board) {
      for (const cell of row) {
        if (cell.blocker?.type === "emotionKnot") continue;
        cell.tile = randomTile(tileSet, rng);
      }
    }
    if (findMatches(board).length === 0 && hasValidSwap(board)) return;
  }
}

function boardSignature(board: Board) {
  return board
    .map((row) =>
      row
        .map((cell) => `${cell.tile?.type ?? "0"}${cell.tile?.booster ?? ""}${cell.blocker?.type ?? ""}${cell.blocker?.hp ?? ""}`)
        .join(","),
    )
    .join("|");
}

export function mergeCounts<T extends string>(a: Partial<Record<T, number>>, b: Partial<Record<T, number>>) {
  const merged: Partial<Record<T, number>> = { ...a };
  for (const key of Object.keys(b) as T[]) {
    merged[key] = (merged[key] ?? 0) + (b[key] ?? 0);
  }
  return merged;
}

export function applyMoveToGoals(progress: GoalProgress, result: MoveResult, score: number, level: LevelConfig): GoalProgress {
  const next = { ...progress };
  for (const goal of level.goals) {
    const key = goalKey(goal);
    if (goal.type === "collect" && goal.tile) next[key] += result.collected[goal.tile] ?? 0;
    if (goal.type === "clearBlocker" && goal.blocker) next[key] += result.blockersCleared[goal.blocker] ?? 0;
    if (goal.type === "connectPair") next[key] += result.litPaths > 0 ? 1 : 0;
    if (goal.type === "lightPath") next[key] += result.litPaths;
    if (goal.type === "score") next[key] = score;
  }
  return next;
}

export function goalsComplete(level: LevelConfig, progress: GoalProgress) {
  return level.goals.every((goal) => (progress[goalKey(goal)] ?? 0) >= goal.target);
}

export function calculateStars(level: LevelConfig, movesLeft: number, score: number) {
  if (movesLeft <= 0 && score <= 0) return 1;
  const twoStar = Math.max(3, Math.ceil(level.moves * 0.18));
  const threeStar = Math.max(6, Math.ceil(level.moves * 0.34));
  if (movesLeft >= threeStar || score >= level.moves * 700) return 3;
  if (movesLeft >= twoStar || score >= level.moves * 420) return 2;
  return 1;
}
