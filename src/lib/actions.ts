// @ts-nocheck
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { clearAllData, resetDemoData } from "./sample-data";
import { getCurrentUser } from "./queries";

function text(formData: FormData, key: string, fallback = "") {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function optionalText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function intValue(formData: FormData, key: string, fallback = 0) {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? value : fallback;
}

function idValue(formData: FormData, key = "id") {
  return intValue(formData, key, 0);
}

export async function saveTrainingSessionAction(formData: FormData) {
  const user = await getCurrentUser();
  const id = idValue(formData);
  const data = {
    userId: user.id,
    date: new Date(`${text(formData, "date")}T${text(formData, "time", "19:30")}:00`),
    courtName: text(formData, "courtName", "未命名球场"),
    venueType: text(formData, "venueType", "OUTDOOR"),
    durationMinutes: intValue(formData, "durationMinutes", 60),
    bodyState: text(formData, "bodyState", "NORMAL"),
    trainingType: text(formData, "trainingType", "SHOOTING"),
    summary: text(formData, "summary", "本次训练暂无总结。"),
    nextFocus: text(formData, "nextFocus", "下次继续补充训练重点。")
  };

  const session = id
    ? await prisma.trainingSession.update({ where: { id }, data })
    : await prisma.trainingSession.create({ data });

  revalidatePath("/");
  revalidatePath("/sessions");
  revalidatePath(`/sessions/${session.id}`);
  redirect(`/sessions/${session.id}`);
}

export async function deleteTrainingSessionAction(formData: FormData) {
  const id = idValue(formData);
  if (id) {
    await prisma.trainingSession.delete({ where: { id } });
  }
  revalidatePath("/");
  revalidatePath("/sessions");
  redirect("/sessions");
}

export async function deleteShotAction(formData: FormData) {
  const id = idValue(formData);
  const sessionId = idValue(formData, "trainingSessionId");
  if (id) {
    await prisma.shotAttempt.delete({ where: { id } });
  }
  revalidatePath("/");
  revalidatePath("/analysis");
  revalidatePath(`/sessions/${sessionId}`);
}

export async function updateVideoAnalysisAction(formData: FormData) {
  const id = idValue(formData);
  const trainingSessionId = idValue(formData, "trainingSessionId");
  if (id) {
    await prisma.videoUpload.update({
      where: { id },
      data: {
        note: optionalText(formData, "note"),
        releasePoint: optionalText(formData, "releasePoint"),
        elbowOut: optionalText(formData, "elbowOut"),
        bodyBalance: optionalText(formData, "bodyBalance"),
        kneePower: optionalText(formData, "kneePower"),
        wristFollow: optionalText(formData, "wristFollow"),
        rhythm: optionalText(formData, "rhythm")
      }
    });
  }
  revalidatePath(`/sessions/${trainingSessionId}`);
}

export async function deleteVideoAction(formData: FormData) {
  const id = idValue(formData);
  const trainingSessionId = idValue(formData, "trainingSessionId");
  if (id) await prisma.videoUpload.delete({ where: { id } });
  revalidatePath(`/sessions/${trainingSessionId}`);
}

export async function saveTeamAction(formData: FormData) {
  const id = idValue(formData);
  const data = {
    abbreviation: text(formData, "abbreviation").toUpperCase(),
    name: text(formData, "name"),
    city: text(formData, "city"),
    conference: text(formData, "conference", "西部"),
    division: text(formData, "division", "未分区"),
    primaryColor: text(formData, "primaryColor", "#f97316"),
    secondaryColor: text(formData, "secondaryColor", "#111827"),
    logoUrl: optionalText(formData, "logoUrl"),
    isActive: formData.get("isActive") !== "false"
  };

  if (id) {
    await prisma.nbaTeam.update({ where: { id }, data });
  } else {
    await prisma.nbaTeam.create({ data });
  }
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function deleteTeamAction(formData: FormData) {
  const id = idValue(formData);
  if (id) await prisma.nbaTeam.delete({ where: { id } });
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function savePlayerAction(formData: FormData) {
  const id = idValue(formData);
  const teamId = idValue(formData, "teamId") || null;
  const data = {
    teamId,
    name: text(formData, "name"),
    englishName: text(formData, "englishName"),
    position: text(formData, "position", "G"),
    jerseyNumber: optionalText(formData, "jerseyNumber"),
    height: optionalText(formData, "height"),
    weight: optionalText(formData, "weight"),
    status: text(formData, "status", "ACTIVE"),
    strengths: optionalText(formData, "strengths")
  };

  if (id) {
    await prisma.nbaPlayer.update({ where: { id }, data });
  } else {
    await prisma.nbaPlayer.create({ data });
  }
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function deletePlayerAction(formData: FormData) {
  const id = idValue(formData);
  if (id) await prisma.nbaPlayer.delete({ where: { id } });
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function saveFavoritePlayerAction(formData: FormData) {
  const user = await getCurrentUser();
  const playerId = idValue(formData, "playerId");
  if (playerId) {
    await prisma.favoritePlayer.upsert({
      where: { userId_playerId: { userId: user.id, playerId } },
      create: { userId: user.id, playerId, reason: optionalText(formData, "reason") },
      update: { reason: optionalText(formData, "reason") }
    });
  }
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function deleteFavoritePlayerAction(formData: FormData) {
  const id = idValue(formData);
  if (id) await prisma.favoritePlayer.delete({ where: { id } });
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function saveFavoriteTeamAction(formData: FormData) {
  const user = await getCurrentUser();
  const teamId = idValue(formData, "teamId");
  if (teamId) {
    await prisma.favoriteTeam.upsert({
      where: { userId_teamId: { userId: user.id, teamId } },
      create: { userId: user.id, teamId, reason: optionalText(formData, "reason") },
      update: { reason: optionalText(formData, "reason") }
    });
  }
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function deleteFavoriteTeamAction(formData: FormData) {
  const id = idValue(formData);
  if (id) await prisma.favoriteTeam.delete({ where: { id } });
  revalidatePath("/nba");
  revalidatePath("/admin");
}

export async function saveLearningNoteAction(formData: FormData) {
  const user = await getCurrentUser();
  await prisma.learningNote.create({
    data: {
      userId: user.id,
      weakness: text(formData, "weakness"),
      referencePlayer: text(formData, "referencePlayer"),
      focus: text(formData, "focus"),
      note: text(formData, "note", "待补充学习备注。")
    }
  });
  revalidatePath("/learn");
}

export async function deleteLearningNoteAction(formData: FormData) {
  const id = idValue(formData);
  if (id) await prisma.learningNote.delete({ where: { id } });
  revalidatePath("/learn");
}

export async function importSampleDataAction() {
  await resetDemoData(prisma);
  revalidatePath("/", "layout");
}

export async function clearTestDataAction() {
  await clearAllData(prisma);
  await getCurrentUser();
  revalidatePath("/", "layout");
}
