"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Check, X, Plus, Trash2, Camera, Loader2 } from "lucide-react";
import gymConfig from "@/gym.config";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
type Day = (typeof DAYS)[number];

type Plan = { _id?: string; day: Day; name: string; exercises: string[] };

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export default function WorkoutPlans() {
  const [plans, setPlans] = useState<Record<Day, Plan>>(() => {
    const init = {} as Record<Day, Plan>;
    DAYS.forEach((d) => { init[d] = { day: d, name: "", exercises: [] }; });
    return init;
  });

  const [loading, setLoading] = useState(true);
  const [editingDay, setEditingDay] = useState<Day | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftExercises, setDraftExercises] = useState<string[]>([]);
  const [newExercise, setNewExercise] = useState("");
  const [saving, setSaving] = useState(false);

  // AI scan state
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/workout-plans");
    const json = await res.json();
    setPlans((prev) => {
      const next = { ...prev };
      (json.plans ?? []).forEach((p: Plan) => { next[p.day] = p; });
      return next;
    });
    setLoading(false);
  }, []);

  useEffect(() => { fetchPlans(); }, [fetchPlans]);

  function startEdit(day: Day) {
    const plan = plans[day];
    setEditingDay(day);
    setDraftName(plan.name);
    setDraftExercises([...plan.exercises]);
    setNewExercise("");
  }

  function cancelEdit() {
    setEditingDay(null);
    setNewExercise("");
  }

  function addDraftExercise() {
    const trimmed = newExercise.trim();
    if (!trimmed) return;
    setDraftExercises((prev) => [...prev, trimmed]);
    setNewExercise("");
  }

  function removeDraftExercise(i: number) {
    setDraftExercises((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function saveDay() {
    if (!editingDay) return;
    setSaving(true);
    const body = { day: editingDay, name: draftName, exercises: draftExercises };
    const res = await fetch("/api/workout-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    setPlans((prev) => ({ ...prev, [editingDay]: json }));
    setSaving(false);
    setEditingDay(null);
  }

  // ── AI photo scan ────────────────────────────────────────────────

  async function handleScanFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset
    setScanError(null);
    setScanPreview(URL.createObjectURL(file));
    setScanning(true);

    // Read as base64
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      // dataUrl = "data:<mimeType>;base64,<data>"
      const [meta, imageBase64] = dataUrl.split(",");
      const mimeType = meta.replace("data:", "").replace(";base64", "");

      try {
        const res = await fetch("/api/parse-workout-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64, mimeType }),
        });
        const json = await res.json();

        if (!res.ok) {
          setScanError(json.error ?? "Something went wrong");
          setScanning(false);
          return;
        }

        // Save each day returned by Gemini
        const parsed: Record<Day, { name: string; exercises: string[] }> = json.plan;
        const days = Object.keys(parsed) as Day[];

        // Save all days in parallel
        await Promise.all(
          days.map((day) =>
            fetch("/api/workout-plans", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ day, name: parsed[day].name, exercises: parsed[day].exercises }),
            })
          )
        );

        // Refresh UI
        await fetchPlans();
        setScanError(null);
      } catch {
        setScanError("Network error. Please try again.");
      } finally {
        setScanning(false);
        // Reset file input so same file can be re-uploaded
        if (fileRef.current) fileRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  }

  // ────────────────────────────────────────────────────────────────

  if (loading) return <p className="text-sm text-zinc-400">Loading…</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900">Weekly Split</h2>
          <p className="text-sm text-zinc-500">Set your training plan for each day of the week.</p>
        </div>

        {/* AI scan button */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleScanFile}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={scanning}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60 shrink-0"
          style={{ backgroundColor: gymConfig.brand.primary }}
        >
          {scanning ? (
            <><Loader2 size={15} className="animate-spin" /> Scanning…</>
          ) : (
            <><Camera size={15} /> Scan Photo</>
          )}
        </button>
      </div>

      {/* Scan error */}
      {scanError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start justify-between gap-3">
          <p className="text-sm text-red-700">{scanError}</p>
          <button onClick={() => setScanError(null)}><X size={14} className="text-red-400" /></button>
        </div>
      )}

      {/* Scan preview thumbnail */}
      {scanPreview && (
        <div className="flex items-center gap-3 bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={scanPreview} alt="Scanned plan" className="h-16 w-16 object-cover rounded-lg border border-zinc-200" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-zinc-700">
              {scanning ? "AI is reading your plan…" : "Plan scanned and applied!"}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              {scanning ? "This takes a few seconds." : "Review each day below and edit if needed."}
            </p>
          </div>
          {!scanning && (
            <button onClick={() => setScanPreview(null)}>
              <X size={14} className="text-zinc-400" />
            </button>
          )}
        </div>
      )}

      <div className="grid gap-3">
        {DAYS.map((day) => {
          const plan = plans[day];
          const isEditing = editingDay === day;
          const isEmpty = !plan.name && plan.exercises.length === 0;

          return (
            <div
              key={day}
              className="bg-white border border-zinc-200 rounded-xl overflow-hidden"
            >
              {/* Day header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-zinc-900 w-24">{capitalize(day)}</span>
                  {plan.name ? (
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: gymConfig.brand.primary }}
                    >
                      {plan.name}
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-400">Rest / unplanned</span>
                  )}
                </div>
                <button
                  onClick={() => isEditing ? cancelEdit() : startEdit(day)}
                  className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500"
                >
                  {isEditing ? <X size={15} /> : <Pencil size={14} />}
                </button>
              </div>

              {/* Exercise chips — collapsed view */}
              {!isEditing && plan.exercises.length > 0 && (
                <div className="px-4 py-3 flex flex-wrap gap-2">
                  {plan.exercises.map((ex, i) => (
                    <span key={i} className="text-xs bg-zinc-100 text-zinc-700 rounded-full px-3 py-1">
                      {ex}
                    </span>
                  ))}
                </div>
              )}

              {!isEditing && isEmpty && (
                <div className="px-4 py-3">
                  <button
                    onClick={() => startEdit(day)}
                    className="text-xs text-zinc-400 hover:text-zinc-600 flex items-center gap-1"
                  >
                    <Plus size={12} /> Add exercises
                  </button>
                </div>
              )}

              {/* Edit panel */}
              {isEditing && (
                <div className="px-4 py-4 space-y-4 bg-zinc-50">
                  {/* day name */}
                  <div>
                    <label className="text-xs font-medium text-zinc-500 block mb-1">Day name</label>
                    <input
                      type="text"
                      placeholder="e.g. Push Day, Leg Day, Rest Day"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm bg-white text-zinc-900 placeholder:text-zinc-400"
                    />
                  </div>

                  {/* exercise list */}
                  {draftExercises.length > 0 && (
                    <div className="space-y-2">
                      {draftExercises.map((ex, i) => (
                        <div key={i} className="flex items-center gap-2 bg-white border border-zinc-200 rounded-lg px-3 py-2">
                          <span className="flex-1 text-sm text-zinc-800">{ex}</span>
                          <button onClick={() => removeDraftExercise(i)}>
                            <Trash2 size={13} className="text-zinc-300 hover:text-red-400" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* add exercise input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add exercise…"
                      value={newExercise}
                      onChange={(e) => setNewExercise(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addDraftExercise())}
                      className="flex-1 border border-zinc-200 rounded-lg px-3 py-2 text-sm bg-white text-zinc-900 placeholder:text-zinc-400"
                    />
                    <button
                      type="button"
                      onClick={addDraftExercise}
                      className="px-3 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-600"
                    >
                      <Plus size={15} />
                    </button>
                  </div>

                  {/* save */}
                  <button
                    onClick={saveDay}
                    disabled={saving}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white"
                    style={{ backgroundColor: gymConfig.brand.primary }}
                  >
                    <Check size={14} />
                    {saving ? "Saving…" : "Save"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
