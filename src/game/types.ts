export type TileType = "heart" | "moon" | "key" | "feather" | "shell" | "letter" | "drop";

export type BoosterType = "beamHorizontal" | "beamVertical" | "ripple" | "resonance";

export type BlockerType = "misunderstandingCloud" | "silentLock" | "emotionKnot" | "boundaryWall";

export type GoalType = "collect" | "clearBlocker" | "score" | "connectPair" | "lightPath";

export type BoardPosition = {
  row: number;
  col: number;
};

export type Tile = {
  id: string;
  type: TileType;
  booster?: BoosterType;
};

export type Blocker = {
  type: BlockerType;
  hp: number;
};

export type Cell = {
  tile: Tile | null;
  blocker?: Blocker;
  lit?: boolean;
};

export type Board = Cell[][];

export type LevelGoal = {
  type: GoalType;
  tile?: TileType;
  blocker?: BlockerType;
  target: number;
};

export type LevelConfig = {
  id: string;
  chapterId: string;
  index: number;
  name: string;
  chapterName: string;
  introText: string;
  rows: number;
  cols: number;
  moves: number;
  tileSet: TileType[];
  goals: LevelGoal[];
  blockers?: Array<BoardPosition & { type: BlockerType; hp: number }>;
  storyFragment?: string;
};

export type GoalProgress = Record<string, number>;

export type GameStatus = "playing" | "won" | "lost";

export type MoveResult = {
  board: Board;
  scoreDelta: number;
  cascades: number;
  collected: Partial<Record<TileType, number>>;
  blockersCleared: Partial<Record<BlockerType, number>>;
  litPaths: number;
};

export type SavedProgress = {
  version: number;
  unlockedLevel: number;
  starsByLevel: Record<string, number>;
  coins: number;
  completedStories: string[];
};
