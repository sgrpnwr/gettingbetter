"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Trash2, ChevronUp, Check, ChevronDown, TrendingUp, X } from "lucide-react";
import gymConfig from "@/gym.config";

/* ─── Types ────────────────────────────────────────────────────── */

type SetEntry    = { reps: string; weight: string };
type ExerciseEntry = { name: string; sets: SetEntry[] };
type WorkoutFormState = { date: string; exercises: ExerciseEntry[]; note: string };

type SessionEntry = {
  logId: string;
  date: string;
  sets: { reps: number; weight: number }[];
  note?: string;
};

type ChartPoint = { date: string; maxWeight: number; totalVolume: number };

type ExerciseHistory = {
  name: string;
  sessions: SessionEntry[];
  chartData: ChartPoint[];
};

/* ─── Helpers ───────────────────────────────────────────────────── */

function todayISO() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function blankExercise(): ExerciseEntry {
  return { name: "", sets: [{ reps: "", weight: "" }] };
}

/* ─── Mini SVG bar chart ────────────────────────────────────────── */

function ProgressChart({ data, metric }: { data: ChartPoint[]; metric: "maxWeight" | "totalVolume" }) {
  if (data.length < 2) return null;
  const W = 480, H = 100, PAD = 8;
  const values = data.map((d) => d[metric]);
  const max = Math.max(...values, 1);
  const slotW = (W - PAD * 2) / data.length;
  const barW = Math.max(Math.floor(slotW - 3), 3);

  return (
    <svg viewBox={`0 0 ${W} ${H + 28}`} width="100%" className="block">
      {data.map((d, i) => {
        const val = d[metric];
        const bh = Math.round((val / max) * H);
        const x = PAD + i * slotW + (slotW - barW) / 2;
        return (
          <g key={i}>
            <rect x={x} y={H - bh} width={barW} height={bh} rx={2}
              fill={gymConfig.brand.primary} opacity={i === data.length - 1 ? 1 : 0.55} />
            <title>{fmtDate(d.date)}: {val}{metric === "maxWeight" ? " kg" : " vol"}</title>
          </g>
        );
      })}
      <text x={PAD} y={H + 16} fontSize={9} fill="#71717a">{fmtDate(data[0].date)}</text>
      <text x={W - PAD} y={H + 16} fontSize={9} fill="#71717a" textAnchor="end">{fmtDate(data[data.length - 1].date)}</text>
    </svg>
  );
}

/* ─── Exercise combobox ─────────────────────────────────────────── */

function ExerciseCombobox({
  value, onChange, suggestions,
}: { value: string; onChange: (v: string) => void; suggestions: string[] }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState(value);
  const ref = useRef<HTMLDivElement>(null);

  // close on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const filtered = suggestions.filter((s) =>
    s.toLowerCase().includes(filter.toLowerCase())
  );

  function select(name: string) {
    onChange(name);
    setFilter(name);
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative flex-1">
      <input
        type="text"
        placeholder="Exercise name (e.g. Bench Press)"
        value={filter}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setFilter(e.target.value); onChange(e.target.value); setOpen(true); }}
        className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm bg-white text-zinc-900 placeholder:text-zinc-400"
      />
      {open && (filtered.length > 0) && (
        <ul className="absolute z-20 top-full mt-1 w-full bg-white border border-zinc-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
          {filtered.map((name) => (
            <li key={name}>
              <button
                type="button"
                onMouseDown={() => select(name)}
                className="w-full text-left px-3 py-2 text-sm text-zinc-800 hover:bg-zinc-50"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ─── Exercise history card ─────────────────────────────────────── */

function ExerciseCard({ history, onDelete }: { history: ExerciseHistory; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [metric, setMetric] = useState<"maxWeight" | "totalVolume">("maxWeight");

  async function deleteSession(logId: string) {
    await fetch(`/api/workout-logs?id=${logId}`, { method: "DELETE" });
    onDelete();
  }

  const last = history.sessions[0]; // newest first
  const lastMax = last ? Math.max(...last.sets.map((s) => s.weight)) : null;

  return (
    <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
      {/* header — always visible */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-zinc-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="font-semibold text-zinc-900 text-sm">{history.name}</span>
          {lastMax !== null && (
            <span className="text-xs text-zinc-400">
              Last: {fmtDate(last.date)} · {lastMax} kg
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400">{history.sessions.length} session{history.sessions.length !== 1 ? "s" : ""}</span>
          {open ? <ChevronUp size={15} className="text-zinc-400" /> : <ChevronDown size={15} className="text-zinc-400" />}
        </div>
      </button>

      {/* expanded — session history */}
      {open && (
        <div className="border-t border-zinc-100 px-4 py-4 space-y-4 bg-zinc-50">

          {/* chart */}
          {history.chartData.length >= 2 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp size={13} style={{ color: gymConfig.brand.primary }} />
                <span className="text-xs font-semibold text-zinc-600">Progress</span>
                <div className="flex gap-1 ml-auto">
                  {(["maxWeight", "totalVolume"] as const).map((m) => (
                    <button key={m} onClick={() => setMetric(m)}
                      className={`px-2 py-0.5 rounded text-xs font-medium border transition-colors ${
                        metric === m ? "text-white border-transparent" : "text-zinc-500 border-zinc-200"
                      }`}
                      style={metric === m ? { backgroundColor: gymConfig.brand.primary } : {}}
                    >
                      {m === "maxWeight" ? "Weight" : "Volume"}
                    </button>
                  ))}
                </div>
              </div>
              <ProgressChart data={history.chartData} metric={metric} />
            </div>
          )}

          {/* sessions list */}
          <div className="space-y-3">
            {history.sessions.map((session, si) => (
              <div key={si} className="bg-white rounded-xl border border-zinc-200 px-4 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-700">{fmtDate(session.date)}</span>
                  {session.note && <span className="text-xs text-zinc-400 italic flex-1 truncate">{session.note}</span>}
                  {si === 0 && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white shrink-0"
                      style={{ backgroundColor: gymConfig.brand.primary }}>
                      Latest
                    </span>
                  )}
                  <button
                    onClick={() => deleteSession(session.logId)}
                    className="p-1 rounded-lg hover:bg-zinc-100 text-zinc-300 hover:text-red-500 shrink-0"
                    title="Delete session"
                  >
                    <X size={13} />
                  </button>
                </div>
                <div className="space-y-1">
                  {session.sets.map((set, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-sm">
                      <span className="text-zinc-400 text-xs w-12">Set {idx + 1}</span>
                      <span className="font-medium text-zinc-900">{set.weight} kg</span>
                      <span className="text-zinc-400">×</span>
                      <span className="font-medium text-zinc-900">{set.reps} reps</span>
                      <span className="text-zinc-400 text-xs ml-auto">
                        {(set.weight * set.reps).toFixed(0)} kg vol
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-1 border-t border-zinc-100 flex gap-4 text-xs text-zinc-500">
                  <span>Max: <strong className="text-zinc-800">{Math.max(...session.sets.map((s) => s.weight))} kg</strong></span>
                  <span>Total vol: <strong className="text-zinc-800">{session.sets.reduce((s, x) => s + x.reps * x.weight, 0)} kg</strong></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main component ────────────────────────────────────────────── */

type RawLog = { _id: string; date: string; exercises: { name: string; sets: { reps: number; weight: number }[] }[]; note?: string };

export default function WorkoutLog() {
  const [exerciseNames, setExerciseNames] = useState<string[]>([]);
  const [histories, setHistories] = useState<ExerciseHistory[]>([]);
  const [rawLogs, setRawLogs] = useState<RawLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<WorkoutFormState>({
    date: todayISO(),
    exercises: [blankExercise()],
    note: "",
  });

  /* Fetch all sessions, group by exercise */
  const fetchAll = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/workout-logs");
    const json = await res.json();
    const logs: RawLog[] = json.logs ?? [];
    setRawLogs(logs);

    // Collect unique exercise names
    const names = Array.from(new Set(logs.flatMap((l) => l.exercises.map((e) => e.name)))).sort();
    setExerciseNames(names);

    // Build per-exercise history from the already-loaded logs
    const map = new Map<string, SessionEntry[]>();
    logs.forEach((log) => {
      log.exercises.forEach((ex) => {
        if (!map.has(ex.name)) map.set(ex.name, []);
        map.get(ex.name)!.push({ logId: log._id, date: log.date, sets: ex.sets, note: log.note });
      });
    });

    const built: ExerciseHistory[] = names.map((name) => {
      const sessions = (map.get(name) ?? []).sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      const chartData = [...sessions].reverse().map((s) => ({
        date: s.date,
        maxWeight: s.sets.length ? Math.max(...s.sets.map((x) => x.weight)) : 0,
        totalVolume: s.sets.reduce((sum, x) => sum + x.reps * x.weight, 0),
      }));
      return { name, sessions, chartData };
    });

    setHistories(built);
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* Form helpers */
  function addExercise() {
    setForm((f) => ({ ...f, exercises: [...f.exercises, blankExercise()] }));
  }

  function removeExercise(i: number) {
    setForm((f) => ({ ...f, exercises: f.exercises.filter((_, idx) => idx !== i) }));
  }

  function updateExerciseName(i: number, name: string) {
    setForm((f) => {
      const ex = [...f.exercises];
      ex[i] = { ...ex[i], name };
      return { ...f, exercises: ex };
    });
  }

  function addSet(i: number) {
    setForm((f) => {
      const ex = [...f.exercises];
      ex[i] = { ...ex[i], sets: [...ex[i].sets, { reps: "", weight: "" }] };
      return { ...f, exercises: ex };
    });
  }

  function removeSet(ei: number, si: number) {
    setForm((f) => {
      const ex = [...f.exercises];
      ex[ei] = { ...ex[ei], sets: ex[ei].sets.filter((_, idx) => idx !== si) };
      return { ...f, exercises: ex };
    });
  }

  function updateSet(ei: number, si: number, field: "reps" | "weight", val: string) {
    setForm((f) => {
      const ex = [...f.exercises];
      const sets = [...ex[ei].sets];
      sets[si] = { ...sets[si], [field]: val };
      ex[ei] = { ...ex[ei], sets };
      return { ...f, exercises: ex };
    });
  }

  async function deleteSession(id: string) {
    await fetch(`/api/workout-logs?id=${id}`, { method: "DELETE" });
    fetchAll();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      date: form.date,
      note: form.note,
      exercises: form.exercises
        .filter((ex) => ex.name.trim())
        .map((ex) => ({
          name: ex.name.trim(),
          sets: ex.sets
            .filter((s) => s.reps && s.weight)
            .map((s) => ({ reps: Number(s.reps), weight: Number(s.weight) })),
        })),
    };
    await fetch("/api/workout-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    setShowForm(false);
    setForm({ date: todayISO(), exercises: [blankExercise()], note: "" });
    fetchAll();
  }

  /* ── render ── */
  return (
    <div className="space-y-6">

      {/* ── Header + Log button ── */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-zinc-900">Workout Log</h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ backgroundColor: gymConfig.brand.primary }}
        >
          {showForm ? <ChevronUp size={15} /> : <Plus size={15} />}
          {showForm ? "Cancel" : "Log Workout"}
        </button>
      </div>

      {/* ── Log form ── */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-5">
          {/* date + note */}
          <div className="flex gap-3 flex-wrap">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-zinc-500">Date</label>
              <input
                type="date" value={form.date} max={todayISO()}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-40">
              <label className="text-xs font-medium text-zinc-500">Session note (optional)</label>
              <input
                type="text" placeholder="e.g. felt strong today"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                className="border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400"
              />
            </div>
          </div>

          {/* exercises */}
          <div className="space-y-4">
            {form.exercises.map((ex, ei) => (
              <div key={ei} className="bg-zinc-50 rounded-xl p-4 space-y-3">
                {/* exercise name combobox */}
                <div className="flex items-center gap-2">
                  <ExerciseCombobox
                    value={ex.name}
                    onChange={(name) => updateExerciseName(ei, name)}
                    suggestions={exerciseNames}
                  />
                  {form.exercises.length > 1 && (
                    <button type="button" onClick={() => removeExercise(ei)}>
                      <Trash2 size={15} className="text-zinc-400 hover:text-red-500" />
                    </button>
                  )}
                </div>

                {/* sets header */}
                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs font-medium text-zinc-400 px-1">
                  <span>Reps</span><span>Weight (kg)</span><span />
                </div>

                {/* sets */}
                {ex.sets.map((s, si) => (
                  <div key={si} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                    <input
                      type="number" min="1" placeholder="12"
                      value={s.reps}
                      onChange={(e) => updateSet(ei, si, "reps", e.target.value)}
                      className="border border-zinc-200 rounded-lg px-3 py-2 text-sm bg-white text-zinc-900 placeholder:text-zinc-400"
                    />
                    <input
                      type="number" min="0" step="0.5" placeholder="60"
                      value={s.weight}
                      onChange={(e) => updateSet(ei, si, "weight", e.target.value)}
                      className="border border-zinc-200 rounded-lg px-3 py-2 text-sm bg-white text-zinc-900 placeholder:text-zinc-400"
                    />
                    {ex.sets.length > 1 ? (
                      <button type="button" onClick={() => removeSet(ei, si)}>
                        <Trash2 size={13} className="text-zinc-300 hover:text-red-400" />
                      </button>
                    ) : <span />}
                  </div>
                ))}

                <button type="button" onClick={() => addSet(ei)}
                  className="text-xs text-zinc-500 hover:text-zinc-800 flex items-center gap-1">
                  <Plus size={12} /> Add set
                </button>
              </div>
            ))}
          </div>

          <button type="button" onClick={addExercise}
            className="w-full border border-dashed border-zinc-300 rounded-xl py-3 text-sm text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 flex items-center justify-center gap-2">
            <Plus size={14} /> Add exercise
          </button>

          <button type="submit" disabled={saving}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
            style={{ backgroundColor: gymConfig.brand.primary }}>
            {saving ? "Saving..." : <><Check size={15} /> Save workout</>}
          </button>
        </form>
      )}

      {/* ── Recent Sessions ── */}
      {!loading && rawLogs.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100">
            <h3 className="text-sm font-semibold text-zinc-700">Recent Sessions</h3>
          </div>
          <div className="divide-y divide-zinc-100">
            {rawLogs.map((log) => (
              <div key={log._id} className="flex items-start gap-3 px-4 py-3">
                <span className="text-sm text-zinc-500 w-20 shrink-0 pt-0.5">{fmtDate(log.date)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 leading-snug">
                    {log.exercises.map((e) => e.name).join(", ")}
                  </p>
                  {log.note && <p className="text-xs text-zinc-400 mt-0.5 italic">{log.note}</p>}
                </div>
                <button
                  onClick={() => deleteSession(log._id)}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-red-500 shrink-0"
                  title="Delete session"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Exercise history ── */}
      <div className="space-y-3">
        <h3 className="font-semibold text-zinc-900 text-sm">Progress by Exercise</h3>
        {loading && <p className="text-sm text-zinc-400">Loading…</p>}
        {!loading && histories.length === 0 && (
          <p className="text-sm text-zinc-400">No workouts logged yet. Hit "Log Workout" to start.</p>
        )}
        {histories.map((h) => (
          <ExerciseCard key={h.name} history={h} onDelete={fetchAll} />
        ))}
      </div>
    </div>
  );
}
