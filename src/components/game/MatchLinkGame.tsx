"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Heart, HelpCircle, Lock, Moon, Pause, Play, RefreshCw, RotateCcw, Shell, Sparkles, Star, Waves } from "lucide-react";
import { activateBooster, applyLink, applyMoveToGoals, applySwap, calculateStars, createBoard, goalKey, goalsComplete, initialGoalProgress } from "@/game/engine";
import { getLevel, levels } from "@/game/levels";
import { defaultProgress, loadProgress, saveProgress } from "@/game/storage";
import type { Board, BoardPosition, GameStatus, GoalProgress, LevelConfig, SavedProgress, TileType } from "@/game/types";

const tileMeta: Record<TileType, { label: string; className: string; symbol: string }> = {
  heart: { label: "心动", className: "tile-heart", symbol: "心" },
  moon: { label: "月亮", className: "tile-moon", symbol: "月" },
  key: { label: "钥匙", className: "tile-key", symbol: "钥" },
  feather: { label: "羽毛", className: "tile-feather", symbol: "羽" },
  shell: { label: "贝壳", className: "tile-shell", symbol: "贝" },
  letter: { label: "信笺", className: "tile-letter", symbol: "信" },
  drop: { label: "水滴", className: "tile-drop", symbol: "滴" },
};

const blockerLabels = {
  misunderstandingCloud: "误会云",
  silentLock: "沉默锁",
  emotionKnot: "情绪结",
  boundaryWall: "边界墙",
};

function positionKey(pos: BoardPosition) {
  return `${pos.row}:${pos.col}`;
}

function freshState(level: LevelConfig) {
  return {
    board: createBoard(level),
    movesLeft: level.moves,
    score: 0,
    progress: initialGoalProgress(level),
    status: "playing" as GameStatus,
    message: level.introText,
    selected: null as BoardPosition | null,
    lastStars: 0,
  };
}

export function MatchLinkGame() {
  const [progress, setProgress] = useState<SavedProgress>(defaultProgress);
  const [activeLevelIndex, setActiveLevelIndex] = useState(1);
  const [view, setView] = useState<"map" | "play">("map");
  const activeLevel = useMemo(() => getLevel(activeLevelIndex), [activeLevelIndex]);
  const [state, setState] = useState(() => freshState(activeLevel));

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  function persist(next: SavedProgress) {
    setProgress(next);
    saveProgress(next);
  }

  function startLevel(index: number) {
    const level = getLevel(index);
    setActiveLevelIndex(index);
    setState(freshState(level));
    setView("play");
  }

  function restartLevel() {
    setState(freshState(activeLevel));
  }

  function completeLevel(stars: number, score: number) {
    const previousStars = progress.starsByLevel[activeLevel.id] ?? 0;
    const next: SavedProgress = {
      ...progress,
      unlockedLevel: Math.min(levels.length, Math.max(progress.unlockedLevel, activeLevel.index + 1)),
      starsByLevel: {
        ...progress.starsByLevel,
        [activeLevel.id]: Math.max(previousStars, stars),
      },
      coins: progress.coins + Math.max(0, stars - previousStars) * 25 + Math.floor(score / 5000),
      completedStories:
        activeLevel.storyFragment && !progress.completedStories.includes(activeLevel.storyFragment)
          ? [...progress.completedStories, activeLevel.storyFragment]
          : progress.completedStories,
    };
    persist(next);
  }

  function resolveTurn(board: Board, movesLeft: number, score: number, goalProgress: GoalProgress, scoreDelta: number, message: string) {
    const nextMoves = movesLeft - 1;
    const nextScore = score + scoreDelta;
    const won = goalsComplete(activeLevel, goalProgress);
    const lost = !won && nextMoves <= 0;
    const stars = won ? calculateStars(activeLevel, nextMoves, nextScore) : 0;
    if (won && state.status !== "won") completeLevel(stars, nextScore);
    setState({
      board,
      movesLeft: nextMoves,
      score: nextScore,
      progress: goalProgress,
      status: won ? "won" : lost ? "lost" : "playing",
      selected: null,
      message,
      lastStars: stars,
    });
  }

  function handleCellClick(pos: BoardPosition) {
    if (state.status !== "playing") return;
    const cell = state.board[pos.row]?.[pos.col];
    if (!cell?.tile) return;

    if (cell.tile.booster && !state.selected) {
      const result = activateBooster(state.board, pos, activeLevel.tileSet);
      if (!result) return;
      const goalProgress = applyMoveToGoals(state.progress, result, state.score + result.scoreDelta, activeLevel);
      resolveTurn(result.board, state.movesLeft, state.score, goalProgress, result.scoreDelta, "特殊棋子被点亮了。");
      return;
    }

    if (!state.selected) {
      setState((current) => ({ ...current, selected: pos, message: "选择相邻棋子三消，或选择同类棋子连线。" }));
      return;
    }

    if (positionKey(state.selected) === positionKey(pos)) {
      setState((current) => ({ ...current, selected: null, message: activeLevel.introText }));
      return;
    }

    const swap = applySwap(state.board, state.selected, pos, activeLevel.tileSet);
    if (swap) {
      const goalProgress = applyMoveToGoals(state.progress, swap, state.score + swap.scoreDelta, activeLevel);
      resolveTurn(swap.board, state.movesLeft, state.score, goalProgress, swap.scoreDelta, swap.cascades > 1 ? `连锁 ${swap.cascades} 次。` : "这一步很轻。");
      return;
    }

    if (activeLevel.index >= 21) {
      const link = applyLink(state.board, state.selected, pos, activeLevel.tileSet);
      if (link) {
        const goalProgress = applyMoveToGoals(state.progress, link, state.score + link.scoreDelta, activeLevel);
        resolveTurn(link.board, state.movesLeft, state.score, goalProgress, link.scoreDelta, "路径被点亮了。");
        return;
      }
    }

    setState((current) => ({ ...current, selected: pos, message: activeLevel.index >= 21 ? "这条路径暂时还连不上。" : "这一步不能形成三消。" }));
  }

  const totalStars = Object.values(progress.starsByLevel).reduce((sum, stars) => sum + stars, 0);

  return (
    <div className="game-shell">
      {view === "map" ? (
        <section className="game-map" aria-label="关卡地图">
          <div className="game-hero">
            <div>
              <p className="game-eyebrow">Match Link</p>
              <h1>关系能量连连看</h1>
              <p>用三消收集心动，用连线点亮信任。先完成 30 关 MVP，再继续扩展故事和活动关卡。</p>
              <span className="game-version">MVP v1 · 已接入 30 关</span>
            </div>
            <div className="game-stats">
              <span>
                <Star size={16} /> {totalStars}
              </span>
              <span>
                <Sparkles size={16} /> {progress.coins}
              </span>
              <button type="button" onClick={() => startLevel(progress.unlockedLevel)} className="game-primary">
                <Play size={18} /> 继续
              </button>
            </div>
          </div>

          <div className="chapter-grid">
            {[0, 1, 2].map((chapterIndex) => {
              const chapterLevels = levels.slice(chapterIndex * 10, chapterIndex * 10 + 10);
              return (
                <section className="chapter-band" key={chapterIndex}>
                  <div className="chapter-head">
                    <span>Chapter {chapterIndex + 1}</span>
                    <h2>{chapterLevels[0].chapterName}</h2>
                  </div>
                  <div className="level-road">
                    {chapterLevels.map((level) => {
                      const locked = level.index > progress.unlockedLevel;
                      const stars = progress.starsByLevel[level.id] ?? 0;
                      return (
                        <button
                          className={`level-node ${locked ? "is-locked" : ""} ${level.index === progress.unlockedLevel ? "is-current" : ""}`}
                          key={level.id}
                          type="button"
                          disabled={locked}
                          onClick={() => startLevel(level.index)}
                          title={locked ? "未解锁" : level.name}
                        >
                          {locked ? <Lock size={16} /> : <span>{level.index}</span>}
                          <small>{"★".repeat(stars) || "·"}</small>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="game-play" aria-label="游戏关卡">
          <div className="game-topbar">
            <button className="game-icon-button" type="button" onClick={() => setView("map")} title="返回地图">
              <ArrowLeft size={18} />
            </button>
            <div className="level-title">
              <span>{activeLevel.chapterName}</span>
              <strong>{activeLevel.name}</strong>
            </div>
            <div className="turn-metrics">
              <span>{state.movesLeft} 步</span>
              <span>{state.score}</span>
            </div>
            <button className="game-icon-button" type="button" onClick={restartLevel} title="重开">
              <RotateCcw size={18} />
            </button>
          </div>

          <div className="game-content">
            <aside className="goal-panel">
              <div className="compact-title">
                <span>目标</span>
                <strong>{activeLevel.index >= 21 ? "三消 + 连线" : "三消"}</strong>
              </div>
              <div className="goal-list">
                {activeLevel.goals.map((goal) => {
                  const current = Math.min(state.progress[goalKey(goal)] ?? 0, goal.target);
                  return (
                    <div className="goal-item" key={goalKey(goal)}>
                      <span>{goalLabel(goal)}</span>
                      <strong>
                        {current}/{goal.target}
                      </strong>
                    </div>
                  );
                })}
              </div>
              <p className="game-message">{state.message}</p>
            </aside>

            <div className="board-wrap">
              <div className="match-board" style={{ gridTemplateColumns: `repeat(${activeLevel.cols}, minmax(0, 1fr))` }}>
                {state.board.map((row, rowIndex) =>
                  row.map((cell, colIndex) => {
                    const selected = state.selected?.row === rowIndex && state.selected.col === colIndex;
                    return (
                      <button
                        className={`board-cell ${selected ? "is-selected" : ""} ${cell.lit ? "is-lit" : ""} ${cell.blocker ? `has-${cell.blocker.type}` : ""}`}
                        key={`${rowIndex}-${colIndex}-${cell.tile?.id ?? "empty"}`}
                        type="button"
                        onClick={() => handleCellClick({ row: rowIndex, col: colIndex })}
                        title={cell.tile ? tileMeta[cell.tile.type].label : "空格"}
                      >
                        {cell.tile ? (
                          <span className={`tile ${tileMeta[cell.tile.type].className} ${cell.tile.booster ? "has-booster" : ""}`}>
                            <TileIcon type={cell.tile.type} />
                            {cell.tile.booster ? <i>{boosterMark(cell.tile.booster)}</i> : null}
                          </span>
                        ) : null}
                        {cell.blocker ? <span className="blocker-mark">{blockerShort(cell.blocker.type)}</span> : null}
                      </button>
                    );
                  }),
                )}
              </div>
            </div>

            <aside className="booster-panel">
              <div className="compact-title">
                <span>道具</span>
                <strong>局内</strong>
              </div>
              <button type="button" className="booster-button" onClick={restartLevel}>
                <RefreshCw size={17} /> 洗牌重开
              </button>
              <button type="button" className="booster-button" onClick={() => setState((current) => ({ ...current, message: "提示：先找 4 连，能生成光束。" }))}>
                <HelpCircle size={17} /> 提示
              </button>
              <button type="button" className="booster-button" onClick={() => setState((current) => ({ ...current, message: "暂停时可以先看目标，再继续。" }))}>
                <Pause size={17} /> 暂停
              </button>
            </aside>
          </div>

          {state.status !== "playing" ? (
            <div className="result-layer" role="dialog" aria-modal="true">
              <div className="result-dialog">
                <span className={`result-badge ${state.status}`}>{state.status === "won" ? <Check size={22} /> : <Moon size={22} />}</span>
                <h2>{state.status === "won" ? "这一关被点亮了" : "还差一点点"}</h2>
                <p>{state.status === "won" ? activeLevel.storyFragment ?? "信任不是一下子发生的。" : "可以换一种路径，再试一次。"}</p>
                {state.status === "won" ? <div className="result-stars">{"★".repeat(state.lastStars)}</div> : null}
                <div className="result-actions">
                  <button type="button" className="game-secondary" onClick={restartLevel}>
                    <RotateCcw size={17} /> 再玩一次
                  </button>
                  <button type="button" className="game-primary" onClick={() => (state.status === "won" ? startLevel(Math.min(levels.length, activeLevel.index + 1)) : restartLevel())}>
                    <Play size={17} /> {state.status === "won" ? "下一关" : "重试"}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}

function TileIcon({ type }: { type: TileType }) {
  if (type === "heart") return <Heart size={24} fill="currentColor" />;
  if (type === "moon") return <Moon size={24} fill="currentColor" />;
  if (type === "shell") return <Shell size={24} />;
  if (type === "drop") return <Waves size={24} />;
  return <span>{tileMeta[type].symbol}</span>;
}

function goalLabel(goal: LevelConfig["goals"][number]) {
  if (goal.type === "collect" && goal.tile) return `收集${tileMeta[goal.tile].label}`;
  if (goal.type === "clearBlocker" && goal.blocker) return `清除${blockerLabels[goal.blocker]}`;
  if (goal.type === "connectPair" && goal.tile) return `连接${tileMeta[goal.tile].label}`;
  if (goal.type === "lightPath") return "点亮路径";
  return "达到分数";
}

function blockerShort(type: keyof typeof blockerLabels) {
  if (type === "misunderstandingCloud") return "云";
  if (type === "silentLock") return "锁";
  if (type === "emotionKnot") return "结";
  return "墙";
}

function boosterMark(type: string) {
  if (type === "beamHorizontal") return "一";
  if (type === "beamVertical") return "丨";
  if (type === "resonance") return "共";
  return "涟";
}
