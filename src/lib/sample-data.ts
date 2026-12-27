// @ts-nocheck
import type { PrismaClient } from "@prisma/client";
import { classifyShotZone } from "./shot-zones";

const userData = {
  name: "HoopRadar 训练者",
  email: "me@hoopradar.local"
};

const teamSeeds = [
  ["GSW", "勇士", "金州", "西部", "太平洋赛区", "#fdb927"],
  ["LAL", "湖人", "洛杉矶", "西部", "太平洋赛区", "#552583"],
  ["BOS", "凯尔特人", "波士顿", "东部", "大西洋赛区", "#007a33"],
  ["DEN", "掘金", "丹佛", "西部", "西北赛区", "#0e2240"],
  ["DAL", "独行侠", "达拉斯", "西部", "西南赛区", "#00538c"],
  ["PHX", "太阳", "菲尼克斯", "西部", "太平洋赛区", "#e56020"],
  ["LAC", "快船", "洛杉矶", "西部", "太平洋赛区", "#c8102e"],
  ["MIL", "雄鹿", "密尔沃基", "东部", "中部赛区", "#00471b"],
  ["NYK", "尼克斯", "纽约", "东部", "大西洋赛区", "#f58426"],
  ["MIA", "热火", "迈阿密", "东部", "东南赛区", "#98002e"]
] as const;

const playerSeeds = [
  ["GSW", "斯蒂芬·库里", "Stephen Curry", "PG", "30", "191cm", "三分出手节奏、无球跑位、快速释放"],
  ["GSW", "克莱·汤普森", "Klay Thompson", "SG", "11", "198cm", "接球投篮、身体平衡、低运球准备"],
  ["LAL", "勒布朗·詹姆斯", "LeBron James", "SF", "23", "206cm", "转换推进、篮下终结、阅读防守"],
  ["LAL", "安东尼·戴维斯", "Anthony Davis", "PF/C", "3", "208cm", "护框、顺下终结、中距离"],
  ["BOS", "杰森·塔图姆", "Jayson Tatum", "SF", "0", "203cm", "侧翼单打、后撤步三分"],
  ["BOS", "杰伦·布朗", "Jaylen Brown", "SG/SF", "7", "198cm", "强攻篮筐、转换投篮"],
  ["DEN", "尼古拉·约基奇", "Nikola Jokic", "C", "15", "211cm", "低位策应、节奏变化、手感柔和"],
  ["DEN", "贾马尔·穆雷", "Jamal Murray", "PG", "27", "193cm", "挡拆中距离、急停投篮"],
  ["DAL", "卢卡·东契奇", "Luka Doncic", "PG", "77", "201cm", "节奏变化、后撤步、对抗终结"],
  ["DAL", "凯里·欧文", "Kyrie Irving", "PG", "2", "188cm", "运球创造、左右手终结"],
  ["PHX", "德文·布克", "Devin Booker", "SG", "1", "198cm", "中距离、急停、接球投篮"],
  ["PHX", "凯文·杜兰特", "Kevin Durant", "PF", "35", "211cm", "高出手点、中距离稳定性"],
  ["LAC", "科怀·伦纳德", "Kawhi Leonard", "SF", "2", "201cm", "稳定中距离、核心平衡、防守压迫"],
  ["LAC", "詹姆斯·哈登", "James Harden", "PG", "1", "196cm", "节奏三分、挡拆传球"],
  ["MIL", "扬尼斯·阿德托昆博", "Giannis Antetokounmpo", "PF", "34", "211cm", "篮下冲击、转换终结"],
  ["MIL", "达米安·利拉德", "Damian Lillard", "PG", "0", "188cm", "超远三分、挡拆急停"],
  ["NYK", "杰伦·布伦森", "Jalen Brunson", "PG", "11", "188cm", "脚步、低重心、近框抛投"],
  ["NYK", "OG·阿奴诺比", "OG Anunoby", "SF", "8", "201cm", "3D、底角三分"],
  ["MIA", "吉米·巴特勒", "Jimmy Butler", "SF", "22", "201cm", "造犯规、中距离、强硬终结"],
  ["MIA", "巴姆·阿德巴约", "Bam Adebayo", "C", "13", "206cm", "掩护、短顺下、中距离"]
] as const;

const sessionSeeds = [
  ["2026-06-02", "滨江体育公园 3 号场", "OUTDOOR", 95, "NORMAL", "SHOOTING", "定点投篮节奏不错，右侧 45 度连续短了。", "右侧一运急停和底角三分各 50 次。"],
  ["2026-06-04", "星火篮球馆", "INDOOR", 80, "EXCITED", "HALF_COURT", "半场对抗后体能下降，篮下终结稳定。", "体能后罚球和三分各 30 次。"],
  ["2026-06-07", "社区室外场", "OUTDOOR", 70, "COLD_HAND", "SHOOTING", "手感偏紧，弧顶三分前沿较多。", "降低出手速度，先做近距离单手拨球。"],
  ["2026-06-09", "大学城体育馆", "INDOOR", 110, "TIRED", "MIXED", "疲劳时腿部发力不足，右侧中距离明显掉点。", "加入折返跑后的右侧中距离训练。"],
  ["2026-06-11", "滨江体育公园 1 号场", "OUTDOOR", 90, "NORMAL", "FULL_COURT", "全场后投篮稳定性下降，但篮下命中率不错。", "全场后补 20 个底角三分和 20 个罚球。"]
] as const;

const shotTypeCycle = ["SPOT_UP", "OFF_DRIBBLE", "CATCH_AND_SHOOT", "LAYUP", "HOOK", "FREE_THROW"] as const;

const shotPositions = [
  [10, 24], [90, 24], [50, 76], [29, 62], [71, 62],
  [30, 42], [70, 42], [50, 55], [50, 18], [43, 22],
  [18, 34], [82, 34], [40, 66], [60, 66], [24, 50],
  [76, 50], [50, 48], [55, 20], [45, 20], [50, 12]
] as const;

function madeFor(index: number, zone: string) {
  if (zone === "AT_RIM") return index % 5 !== 0;
  if (zone === "RIGHT_WING_THREE" || zone === "RIGHT_MID_RANGE") return index % 4 === 0;
  if (zone.includes("THREE")) return index % 3 === 0 || index % 7 === 0;
  if (zone === "FREE_THROW_AREA") return index % 2 === 0;
  return index % 3 !== 1;
}

export async function clearAllData(prisma: PrismaClient) {
  await prisma.trainingRecommendation.deleteMany();
  await prisma.learningNote.deleteMany();
  await prisma.nbaPlayerStat.deleteMany();
  await prisma.favoritePlayer.deleteMany();
  await prisma.favoriteTeam.deleteMany();
  await prisma.nbaGame.deleteMany();
  await prisma.nbaPlayer.deleteMany();
  await prisma.nbaTeam.deleteMany();
  await prisma.videoUpload.deleteMany();
  await prisma.shotAttempt.deleteMany();
  await prisma.shootingAnalysis.deleteMany();
  await prisma.trainingSession.deleteMany();
  await prisma.user.deleteMany();
}

export async function resetDemoData(prisma: PrismaClient) {
  await clearAllData(prisma);

  const user = await prisma.user.create({ data: userData });

  const sessions = [];
  for (const [date, courtName, venueType, durationMinutes, bodyState, trainingType, summary, nextFocus] of sessionSeeds) {
    sessions.push(
      await prisma.trainingSession.create({
        data: {
          userId: user.id,
          date: new Date(`${date}T19:30:00+08:00`),
          courtName,
          venueType,
          durationMinutes,
          bodyState,
          trainingType,
          summary,
          nextFocus
        }
      })
    );
  }

  for (let i = 0; i < 100; i += 1) {
    const session = sessions[i % sessions.length];
    const [baseX, baseY] = shotPositions[i % shotPositions.length];
    const x = Math.max(4, Math.min(96, baseX + ((i % 5) - 2) * 1.8));
    const y = Math.max(8, Math.min(88, baseY + ((i % 7) - 3) * 1.4));
    const zone = classifyShotZone(x, y);
    await prisma.shotAttempt.create({
      data: {
        userId: user.id,
        trainingSessionId: session.id,
        made: madeFor(i, zone),
        points: zone.includes("THREE") ? 3 : 2,
        shotType: shotTypeCycle[i % shotTypeCycle.length],
        x,
        y,
        zone,
        note: i % 17 === 0 ? "训练后半段出手，记录节奏变化。" : null
      }
    });
  }

  await prisma.videoUpload.create({
    data: {
      userId: user.id,
      trainingSessionId: sessions[0].id,
      filePath: "/uploads/demo-shot-note.txt",
      note: "示例视频占位记录：正式使用时上传手机拍摄的投篮视频。",
      releasePoint: "出手点略靠前，球离手时手腕跟随还可以。",
      elbowOut: "右肘有轻微外翻。",
      bodyBalance: "接球投篮时平衡较好，运球后略向右漂。",
      kneePower: "后半段膝盖发力不足。",
      wristFollow: "手腕跟随动作完整。",
      rhythm: "准备动作偏慢，建议缩短接球到出手时间。"
    }
  });

  const teamMap = new Map<string, number>();
  for (const [abbreviation, name, city, conference, division, primaryColor] of teamSeeds) {
    const team = await prisma.nbaTeam.create({
      data: { abbreviation, name, city, conference, division, primaryColor, secondaryColor: "#111827" }
    });
    teamMap.set(abbreviation, team.id);
  }

  const playerMap = new Map<string, number>();
  for (const [abbr, name, englishName, position, jerseyNumber, height, strengths] of playerSeeds) {
    const player = await prisma.nbaPlayer.create({
      data: {
        teamId: teamMap.get(abbr),
        name,
        englishName,
        position,
        jerseyNumber,
        height,
        weight: "示例",
        strengths
      }
    });
    playerMap.set(englishName, player.id);
  }

  const today = new Date();
  const gameSeeds = [
    ["GSW", "LAL", -1, "FINAL", 118, 112, "大通中心"],
    ["BOS", "MIA", 0, "SCHEDULED", null, null, "TD 花园"],
    ["DEN", "DAL", 1, "SCHEDULED", null, null, "鲍尔球馆"],
    ["PHX", "LAC", 2, "SCHEDULED", null, null, "足迹中心"],
    ["MIL", "NYK", -2, "FINAL", 104, 108, "费哲论坛"]
  ] as const;

  const games = [];
  for (const [home, away, offset, status, homeScore, awayScore, arena] of gameSeeds) {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    games.push(
      await prisma.nbaGame.create({
        data: {
          homeTeamId: teamMap.get(home)!,
          awayTeamId: teamMap.get(away)!,
          gameDate: date,
          status,
          homeScore,
          awayScore,
          arena,
          notes: status === "FINAL" ? "示例比分，后续可接 API 自动更新。" : "示例赛程，支持手动维护。"
        }
      })
    );
  }

  const statPlayers = ["Stephen Curry", "LeBron James", "Jayson Tatum", "Luka Doncic", "Devin Booker"];
  for (const [index, englishName] of statPlayers.entries()) {
    await prisma.nbaPlayerStat.create({
      data: {
        gameId: games[index % games.length].id,
        playerId: playerMap.get(englishName)!,
        minutes: 34 + index,
        points: 24 + index * 3,
        rebounds: 4 + index,
        assists: 5 + index,
        steals: index % 3,
        blocks: index % 2,
        turnovers: 2,
        fieldGoalsMade: 8 + index,
        fieldGoalsAttempt: 17 + index,
        threeMade: 2 + index,
        threeAttempt: 7 + index
      }
    });
  }

  for (const englishName of ["Stephen Curry", "Klay Thompson", "Devin Booker", "Kawhi Leonard", "Luka Doncic"]) {
    await prisma.favoritePlayer.create({
      data: {
        userId: user.id,
        playerId: playerMap.get(englishName)!,
        reason: "作为个人投篮训练参考球员。"
      }
    });
  }

  for (const abbr of ["GSW", "LAL", "BOS"]) {
    await prisma.favoriteTeam.create({
      data: {
        userId: user.id,
        teamId: teamMap.get(abbr)!,
        reason: "关注赛程、球员状态和投篮风格。"
      }
    });
  }

  await prisma.learningNote.createMany({
    data: [
      { userId: user.id, weakness: "三分弱", referencePlayer: "Curry", focus: "三分出手节奏", note: "练习接球前提前沉球，减少准备动作。" },
      { userId: user.id, weakness: "接球投篮", referencePlayer: "Klay", focus: "接球投篮", note: "先把脚步和肩膀朝向固定，再追求速度。" },
      { userId: user.id, weakness: "中距离弱", referencePlayer: "Booker", focus: "中距离", note: "右侧一运急停 5 组，每组 10 次。" }
    ]
  });

  await prisma.trainingRecommendation.createMany({
    data: [
      {
        userId: user.id,
        trainingSessionId: sessions[3].id,
        title: "右侧需要专项训练",
        body: "右侧 45 度和右侧中距离命中率偏低，下一场先从右侧脚步和出手稳定性开始。",
        severity: "FOCUS",
        ruleKey: "right_side_low",
        zone: "RIGHT_MID_RANGE"
      },
      {
        userId: user.id,
        trainingSessionId: sessions[2].id,
        title: "三分先回到定点",
        body: "三分命中率低于中距离，先做定点三分，不急着增加运球后出手。",
        severity: "INFO",
        ruleKey: "three_vs_mid",
        zone: "TOP_THREE"
      }
    ]
  });

  return user;
}
