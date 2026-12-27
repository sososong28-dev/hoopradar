import { saveTrainingSessionAction } from "@/lib/actions";
import { bodyStateLabels, trainingTypeLabels, venueLabels } from "@/lib/labels";

type SessionFormProps = {
  session?: {
    id: number;
    date: Date;
    courtName: string;
    venueType: string;
    durationMinutes: number;
    bodyState: string;
    trainingType: string;
    summary: string;
    nextFocus: string;
  };
};

function dateValue(date?: Date) {
  const row = date ?? new Date();
  return row.toISOString().slice(0, 10);
}

function timeValue(date?: Date) {
  const row = date ?? new Date();
  return row.toTimeString().slice(0, 5);
}

export function SessionForm({ session }: SessionFormProps) {
  return (
    <form action={saveTrainingSessionAction} className="grid gap-4 rounded-lg border border-white/10 bg-slate-950/60 p-4">
      {session ? <input type="hidden" name="id" value={session.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field">
          <span>日期</span>
          <input name="date" type="date" required defaultValue={dateValue(session?.date)} />
        </label>
        <label className="field">
          <span>时间</span>
          <input name="time" type="time" defaultValue={timeValue(session?.date)} />
        </label>
        <label className="field sm:col-span-2">
          <span>场地名称</span>
          <input name="courtName" required defaultValue={session?.courtName ?? ""} placeholder="例如：滨江体育公园 3 号场" />
        </label>
        <label className="field">
          <span>室内 / 室外</span>
          <select name="venueType" defaultValue={session?.venueType ?? "OUTDOOR"}>
            {Object.entries(venueLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>训练时长（分钟）</span>
          <input name="durationMinutes" type="number" min="1" required defaultValue={session?.durationMinutes ?? 90} />
        </label>
        <label className="field">
          <span>身体状态</span>
          <select name="bodyState" defaultValue={session?.bodyState ?? "NORMAL"}>
            {Object.entries(bodyStateLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>训练类型</span>
          <select name="trainingType" defaultValue={session?.trainingType ?? "SHOOTING"}>
            {Object.entries(trainingTypeLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>今日总结</span>
        <textarea name="summary" required defaultValue={session?.summary ?? ""} placeholder="记录手感、强度、对抗、疲劳点。" />
      </label>
      <label className="field">
        <span>下次重点</span>
        <textarea name="nextFocus" required defaultValue={session?.nextFocus ?? ""} placeholder="例如：右侧 45 度定点 + 疲劳后罚球。" />
      </label>
      <button className="btn-primary" type="submit">{session ? "保存训练记录" : "新增训练记录"}</button>
    </form>
  );
}
