export const venueLabels: Record<string, string> = {
  INDOOR: "室内",
  OUTDOOR: "室外"
};

export const bodyStateLabels: Record<string, string> = {
  TIRED: "疲劳",
  NORMAL: "正常",
  EXCITED: "兴奋",
  COLD_HAND: "手感差"
};

export const trainingTypeLabels: Record<string, string> = {
  SHOOTING: "投篮训练",
  ONE_ON_ONE: "斗牛",
  HALF_COURT: "半场",
  FULL_COURT: "全场",
  DRIBBLING: "运球",
  MIXED: "综合"
};

export const shotTypeLabels: Record<string, string> = {
  SPOT_UP: "定点投篮",
  OFF_DRIBBLE: "运球后投篮",
  CATCH_AND_SHOOT: "接球投篮",
  LAYUP: "上篮",
  HOOK: "勾手",
  FREE_THROW: "罚球"
};

export const shotZoneLabels: Record<string, string> = {
  LEFT_CORNER_THREE: "左底角三分",
  RIGHT_CORNER_THREE: "右底角三分",
  TOP_THREE: "弧顶三分",
  LEFT_WING_THREE: "左侧 45 度三分",
  RIGHT_WING_THREE: "右侧 45 度三分",
  LEFT_MID_RANGE: "左侧中距离",
  RIGHT_MID_RANGE: "右侧中距离",
  FREE_THROW_AREA: "罚球线区域",
  AT_RIM: "篮下"
};

export const gameStatusLabels: Record<string, string> = {
  SCHEDULED: "未开始",
  LIVE: "进行中",
  FINAL: "已结束"
};

export const severityLabels: Record<string, string> = {
  INFO: "观察",
  FOCUS: "重点",
  WARNING: "警报"
};

export const weaknessLabels: Record<string, string> = {
  three: "三分弱",
  mid: "中距离弱",
  right: "右侧弱",
  left: "左侧弱",
  rim: "篮下终结弱",
  slow: "出手慢",
  balance: "身体不平衡"
};

export const referencePlayers = [
  { key: "three", player: "Curry", focus: "三分出手节奏", tip: "观察接球前脚步准备、低重心启动和快速释放，不保存版权视频。" },
  { key: "three", player: "Klay", focus: "接球投篮", tip: "重点看无球移动后的停步、肩膀朝向和稳定出手窗口。" },
  { key: "mid", player: "Booker", focus: "中距离", tip: "学习急停、肩部节奏和中距离出手前的身体控制。" },
  { key: "mid", player: "Kawhi", focus: "稳定中距离", tip: "关注强对抗下的核心稳定、出手点一致性和简单高效的脚步。" },
  { key: "slow", player: "Doncic", focus: "节奏变化", tip: "学习慢快节奏切换、假动作后创造出手空间。" },
  { key: "right", player: "Booker", focus: "右侧脚步", tip: "右侧 45 度和右侧中距离做定点加一运急停组合。" },
  { key: "left", player: "Kawhi", focus: "左侧稳定性", tip: "左侧从接球、试探步到强停出手保持上身垂直。" },
  { key: "rim", player: "Doncic", focus: "篮下终结节奏", tip: "练慢三步、停顿和身体护球后的柔和终结。" },
  { key: "balance", player: "Klay", focus: "身体平衡", tip: "用接球即投训练让脚跟、膝盖和肩膀形成稳定链条。" }
];

export function pct(made: number, attempts: number) {
  if (!attempts) return 0;
  return Math.round((made / attempts) * 1000) / 10;
}

export function formatPct(value: number) {
  return `${Number.isFinite(value) ? value.toFixed(1) : "0.0"}%`;
}
