import { prisma } from "./prisma";
import { generateAdvice, getBodyStateStats, getShotSummary, getTrend, monthRange } from "./analytics";

export async function getCurrentUser() {
  const user = await prisma.user.findFirst({ orderBy: { id: "asc" } });
  if (user) return user;
  return prisma.user.create({ data: { name: "HoopRadar 训练者", email: "me@hoopradar.local" } });
}

export async function getDashboard() {
  const user = await getCurrentUser();
  const { start, end } = monthRange();
  const [sessions, allShots, monthShots, recentSession, games] = await Promise.all([
    prisma.trainingSession.findMany({
      where: { userId: user.id, date: { gte: start, lt: end } },
      include: { shots: true },
      orderBy: { date: "desc" }
    }),
    prisma.shotAttempt.findMany({ where: { userId: user.id }, include: { trainingSession: true } }),
    prisma.shotAttempt.findMany({
      where: { userId: user.id, trainingSession: { date: { gte: start, lt: end } } },
      include: { trainingSession: true }
    }),
    prisma.trainingSession.findFirst({
      where: { userId: user.id },
      include: { shots: true },
      orderBy: { date: "desc" }
    }),
    prisma.nbaGame.findMany({
      include: { homeTeam: true, awayTeam: true },
      orderBy: { gameDate: "asc" },
      take: 4
    })
  ]);

  const summary = getShotSummary(monthShots);
  const allSummary = getShotSummary(allShots);
  const advice = generateAdvice(allShots)[0];

  return {
    user,
    sessions,
    monthShots,
    summary,
    allSummary,
    recentSession,
    advice,
    games
  };
}

export async function getTrainingSessions(filters?: { from?: string; to?: string }) {
  const user = await getCurrentUser();
  const dateFilter: { gte?: Date; lte?: Date } = {};
  if (filters?.from) dateFilter.gte = new Date(`${filters.from}T00:00:00`);
  if (filters?.to) dateFilter.lte = new Date(`${filters.to}T23:59:59`);

  return prisma.trainingSession.findMany({
    where: {
      userId: user.id,
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {})
    },
    include: { shots: true, videos: true },
    orderBy: { date: "desc" }
  });
}

export async function getTrainingSession(id: number) {
  const user = await getCurrentUser();
  return prisma.trainingSession.findFirst({
    where: { id, userId: user.id },
    include: {
      shots: { orderBy: { createdAt: "desc" } },
      videos: { orderBy: { createdAt: "desc" } },
      recommendations: { orderBy: { createdAt: "desc" } }
    }
  });
}

export async function getAnalysisData() {
  const user = await getCurrentUser();
  const shots = await prisma.shotAttempt.findMany({
    where: { userId: user.id },
    include: { trainingSession: true },
    orderBy: { createdAt: "asc" }
  });
  const sessions = await prisma.trainingSession.findMany({ where: { userId: user.id }, orderBy: { date: "desc" } });
  return {
    shots,
    sessions,
    summary: getShotSummary(shots),
    trend: getTrend(shots),
    bodyStates: getBodyStateStats(shots),
    advice: generateAdvice(shots)
  };
}

export async function getNbaRadar() {
  const user = await getCurrentUser();
  const [teams, players, games, stats, favoritePlayers, favoriteTeams] = await Promise.all([
    prisma.nbaTeam.findMany({ include: { players: true }, orderBy: [{ conference: "asc" }, { name: "asc" }] }),
    prisma.nbaPlayer.findMany({ include: { team: true }, orderBy: { englishName: "asc" } }),
    prisma.nbaGame.findMany({ include: { homeTeam: true, awayTeam: true }, orderBy: { gameDate: "asc" } }),
    prisma.nbaPlayerStat.findMany({
      include: { player: { include: { team: true } }, game: true },
      take: 12,
      orderBy: { points: "desc" }
    }),
    prisma.favoritePlayer.findMany({ where: { userId: user.id }, include: { player: { include: { team: true } } } }),
    prisma.favoriteTeam.findMany({ where: { userId: user.id }, include: { team: true } })
  ]);

  return { user, teams, players, games, stats, favoritePlayers, favoriteTeams };
}

export async function getLearningData() {
  const user = await getCurrentUser();
  const notes = await prisma.learningNote.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return { user, notes };
}

export async function getAdminData() {
  const user = await getCurrentUser();
  const [sessions, shots, teams, players, favoritePlayers, favoriteTeams] = await Promise.all([
    prisma.trainingSession.findMany({ where: { userId: user.id }, include: { shots: true }, orderBy: { date: "desc" } }),
    prisma.shotAttempt.findMany({
      where: { userId: user.id },
      include: { trainingSession: true },
      orderBy: { createdAt: "desc" },
      take: 80
    }),
    prisma.nbaTeam.findMany({ orderBy: { abbreviation: "asc" } }),
    prisma.nbaPlayer.findMany({ include: { team: true }, orderBy: { englishName: "asc" } }),
    prisma.favoritePlayer.findMany({ where: { userId: user.id }, include: { player: true } }),
    prisma.favoriteTeam.findMany({ where: { userId: user.id }, include: { team: true } })
  ]);
  return { user, sessions, shots, teams, players, favoritePlayers, favoriteTeams };
}
