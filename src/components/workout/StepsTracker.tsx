"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import gymConfig from "@/gym.config";

type StepsEntry = { _id: string; date: string; steps: number };

function todayISO() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

// Converts any ISO string to local YYYY-MM-DD (avoids UTC slice bug)
function toLocalDateStr(iso: string) {
  const d = new Date(iso);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

/* ─── Shared chart constants ────────────────────────────────────── */

const W = 480, H = 130, PAD = 12;

function GoalLine({ max }: { max: number }) {
  if (max < 10000) return null;
  const y = H - Math.round((10000 / max) * H);
  return (
    <line x1={PAD} y1={y} x2={W - PAD} y2={y}
      stroke="#d4d4d8" strokeWidth={1} strokeDasharray="4 3" />
  );
}

/* ─── Bar chart ─────────────────────────────────────────────────── */

function BarChart({ data }: { data: StepsEntry[] }) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.steps), 1);
  const slotW = (W - PAD * 2) / data.length;
  const barW = Math.max(Math.floor(slotW - 4), 4);
  const todayStr = todayISO();

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H + 36}`} width="100%" className="block">
        <GoalLine max={max} />
        {data.map((d, i) => {
          const bh = Math.round((d.steps / max) * H);
          const x = PAD + i * slotW + (slotW - barW) / 2;
          const y = H - bh;
          const isToday = toLocalDateStr(d.date) === todayStr;
          return (
            <g key={d._id}>
              <rect x={x} y={y} width={barW} height={bh} rx={3}
                fill={gymConfig.brand.primary} opacity={isToday ? 1 : 0.5} />
              <title>{fmtDate(d.date)}: {d.steps.toLocaleString()} steps</title>
              {(data.length <= 10 || i === 0 || i === data.length - 1) && (
                <text x={x + barW / 2} y={H + 14} fontSize={9} fill="#71717a" textAnchor="middle">
                  {fmtDate(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ─── Line chart ────────────────────────────────────────────────── */

function LineChart({ data }: { data: StepsEntry[] }) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.steps), 1);
  const slotW = (W - PAD * 2) / Math.max(data.length - 1, 1);
  const todayStr = todayISO();

  const points = data.map((d, i) => ({
    x: PAD + i * slotW,
    y: H - Math.round((d.steps / max) * H),
    d,
  }));

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath = [
    `M ${points[0].x} ${H}`,
    ...points.map((p) => `L ${p.x} ${p.y}`),
    `L ${points[points.length - 1].x} ${H}`,
    "Z",
  ].join(" ");

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H + 36}`} width="100%" className="block">
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={gymConfig.brand.primary} stopOpacity="0.2" />
            <stop offset="100%" stopColor={gymConfig.brand.primary} stopOpacity="0" />
          </linearGradient>
        </defs>

        <GoalLine max={max} />

        {/* filled area */}
        <path d={areaPath} fill="url(#lineGrad)" />

        {/* line */}
        <polyline points={polyline} fill="none"
          stroke={gymConfig.brand.primary} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* dots */}
        {points.map((p, i) => {
          const isToday = toLocalDateStr(p.d.date) === todayStr;
          return (
            <g key={p.d._id}>
              <circle cx={p.x} cy={p.y} r={isToday ? 5 : 3.5}
                fill={gymConfig.brand.primary} opacity={isToday ? 1 : 0.7} />
              {isToday && <circle cx={p.x} cy={p.y} r={8}
                fill="none" stroke={gymConfig.brand.primary} strokeWidth={1.5} opacity={0.3} />}
              <title>{fmtDate(p.d.date)}: {p.d.steps.toLocaleString()} steps</title>
              {(data.length <= 10 || i === 0 || i === data.length - 1) && (
                <text x={p.x} y={H + 14} fontSize={9} fill="#71717a" textAnchor="middle">
                  {fmtDate(p.d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ─── Main component ────────────────────────────────────────────── */

export default function StepsTracker() {
  const [logs, setLogs] = useState<StepsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [range, setRange] = useState<7 | 30>(30);
  const [chartType, setChartType] = useState<"bar" | "line">("bar");

  const [form, setForm] = useState({ date: todayISO(), steps: "" });

  // Edit/delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSteps, setEditSteps] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/steps?days=${range}`);
    const json = await res.json();
    setLogs(json.logs ?? []);
    setLoading(false);
  }, [range]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.steps) return;
    setSaving(true);
    await fetch("/api/steps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: form.date, steps: Number(form.steps) }),
    });
    setSaving(false);
    setForm((f) => ({ ...f, steps: "" }));
    fetchLogs();
  }

  async function deleteEntry(id: string) {
    await fetch(`/api/steps?id=${id}`, { method: "DELETE" });
    fetchLogs();
  }

  async function saveEdit(id: string) {
    if (!editSteps) return;
    const entry = logs.find((l) => l._id === id);
    if (!entry) return;
    await fetch("/api/steps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: toLocalDateStr(entry.date), steps: Number(editSteps) }),
    });
    setEditingId(null);
    fetchLogs();
  }

  // today's steps from loaded data
  const todayEntry = logs.find((l) => toLocalDateStr(l.date) === todayISO());
  const totalSteps = logs.reduce((s, l) => s + l.steps, 0);
  const avgSteps = logs.length ? Math.round(totalSteps / logs.length) : 0;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-zinc-900">Steps Tracker</h2>

      {/* ── Log form ── */}
      <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-semibold text-zinc-700">Log Steps</h3>
        <div className="flex gap-3 flex-wrap items-end">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-zinc-500">Date</label>
            <input
              type="date"
              value={form.date}
              max={todayISO()}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-700"
            />
          </div>
          <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
            <label className="text-xs font-medium text-zinc-500">Steps</label>
            <input
              type="number" min="0" max="100000" placeholder="8000"
              value={form.steps}
              onChange={(e) => setForm((f) => ({ ...f, steps: e.target.value }))}
              className="border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 placeholder:font-medium"
            />
          </div>
          <button
            type="submit" disabled={saving || !form.steps}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: gymConfig.brand.primary }}
          >
            <Check size={14} />
            {saving ? "Saving…" : "Log"}
          </button>
        </div>
      </form>

      {/* ── Stats strip ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Today", value: todayEntry ? todayEntry.steps.toLocaleString() : "—" },
          { label: `${range}d Avg`, value: avgSteps > 0 ? avgSteps.toLocaleString() : "—" },
          { label: `${range}d Total`, value: totalSteps > 0 ? totalSteps.toLocaleString() : "—" },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white border border-zinc-200 rounded-xl p-4 text-center">
            <p className="text-xs text-zinc-500 mb-1">{label}</p>
            <p className="text-lg font-bold text-zinc-900">{value}</p>
          </div>
        ))}
      </div>

      {/* ── Chart ── */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-semibold text-zinc-700">Daily Steps</h3>
          <div className="flex gap-1">
            {/* chart type */}
            {(["bar", "line"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setChartType(t)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  chartType === t ? "text-white border-transparent" : "text-zinc-600 border-zinc-200 hover:border-zinc-400"
                }`}
                style={chartType === t ? { backgroundColor: gymConfig.brand.primary } : {}}
              >
                {t === "bar" ? "Bar" : "Line"}
              </button>
            ))}
            <div className="w-px bg-zinc-200 mx-1" />
            {/* range */}
            {([7, 30] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  range === r ? "text-white border-transparent" : "text-zinc-600 border-zinc-200 hover:border-zinc-400"
                }`}
                style={range === r ? { backgroundColor: gymConfig.brand.primary } : {}}
              >
                {r}d
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-sm text-zinc-400">Loading…</p>}

        {!loading && logs.length === 0 && (
          <p className="text-sm text-zinc-400">No steps logged in the last {range} days. Start logging!</p>
        )}

        {!loading && logs.length > 0 && (
          <>
            {chartType === "bar" ? <BarChart data={logs} /> : <LineChart data={logs} />}
            <p className="text-xs text-zinc-400">
              Dashed line = 10,000 step goal. Highlighted point = today.
            </p>
          </>
        )}
      </div>

      {/* ── History list ── */}
      {!loading && logs.length > 0 && (
        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100">
            <h3 className="text-sm font-semibold text-zinc-700">History</h3>
          </div>
          <div className="divide-y divide-zinc-100">
            {[...logs].reverse().map((entry) => (
              <div key={entry._id} className="flex items-center gap-3 px-4 py-3">
                <span className="text-sm text-zinc-500 w-20 shrink-0">{fmtDate(entry.date)}</span>

                {editingId === entry._id ? (
                  <>
                    <input
                      type="number" min="0" max="100000"
                      value={editSteps}
                      onChange={(e) => setEditSteps(e.target.value)}
                      autoFocus
                      className="flex-1 border border-zinc-300 rounded-lg px-2 py-1 text-sm text-zinc-900"
                    />
                    <button onClick={() => saveEdit(entry._id)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 text-green-600">
                      <Check size={14} />
                    </button>
                    <button onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400">
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-semibold text-zinc-900">
                      {entry.steps.toLocaleString()} steps
                    </span>
                    <button
                      onClick={() => { setEditingId(entry._id); setEditSteps(String(entry.steps)); }}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => deleteEntry(entry._id)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-red-500"
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
