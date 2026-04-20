"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { calculateAge, formatDate } from "@/lib/utils";
import gymConfig from "@/gym.config";
import { profileSchema, type ProfileFormValues } from "./validations";

export type ProfileData = {
  firstName: string;
  lastName: string;
  dob: string;        // ISO string from MongoDB
  gender: ProfileFormValues["gender"];
  height: number;
  weight: number;
  bloodGroup: ProfileFormValues["bloodGroup"];
  fitnessGoal: string;
};

const inputClass =
  "w-full border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:border-transparent transition bg-white";

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  );
}

function StatBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-zinc-50 rounded-xl p-4 flex flex-col gap-1">
      <span className="text-xs text-zinc-400 uppercase tracking-wider">{label}</span>
      <span className="text-lg font-semibold text-zinc-900">{value}</span>
    </div>
  );
}

const GOAL_LABELS: Record<string, string> = {
  weight_loss: "Weight Loss",
  muscle_gain: "Muscle Gain",
  general_fitness: "General Fitness",
  sports_performance: "Sports Performance",
  rehabilitation: "Rehabilitation",
};

export default function ProfileSection({ profile: initial }: { profile: ProfileData }) {
  const [profile, setProfile] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileFormValues>({
    resolver: yupResolver(profileSchema),
    defaultValues: {
      ...profile,
      dob: new Date(profile.dob),
    },
  });

  async function onSave(values: ProfileFormValues) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error();
      // Update local state so the view reflects changes immediately
      setProfile({ ...profile, ...values, dob: values.dob.toISOString() });
      setEditing(false);
    } catch {
      setError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    reset({ ...profile, dob: new Date(profile.dob) });
    setEditing(false);
    setError("");
  }

  const age = calculateAge(profile.dob);

  // ── View mode ──────────────────────────────────────────────────────────────
  if (!editing) {
    return (
      <div className="max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-zinc-900">
              {profile.firstName} {profile.lastName}
            </h2>
            <p className="text-sm text-zinc-500 capitalize">{profile.gender.replace("_", " ")}</p>
          </div>
          <button
            onClick={() => setEditing(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white transition"
            style={{ backgroundColor: gymConfig.brand.primary }}
          >
            Edit profile
          </button>
        </div>

        {/* Key stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatBadge label="Age"        value={`${age} yrs`} />
          <StatBadge label="Height"     value={`${profile.height} cm`} />
          <StatBadge label="Weight"     value={`${profile.weight} kg`} />
          <StatBadge label="Blood"      value={profile.bloodGroup} />
        </div>

        <div className="bg-zinc-50 rounded-xl p-4 flex flex-col gap-1 mb-3">
          <span className="text-xs text-zinc-400 uppercase tracking-wider">Date of birth</span>
          <span className="text-sm font-medium text-zinc-900">{formatDate(profile.dob)}</span>
        </div>

        <div className="bg-zinc-50 rounded-xl p-4 flex flex-col gap-1">
          <span className="text-xs text-zinc-400 uppercase tracking-wider">Fitness goal</span>
          <span className="text-sm font-medium text-zinc-900">{GOAL_LABELS[profile.fitnessGoal] ?? profile.fitnessGoal}</span>
        </div>
      </div>
    );
  }

  // ── Edit mode ──────────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-zinc-900">Edit profile</h2>
      </div>

      <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" error={errors.firstName?.message}>
            <input {...register("firstName")} className={inputClass} />
          </Field>
          <Field label="Last name" error={errors.lastName?.message}>
            <input {...register("lastName")} className={inputClass} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Date of birth" error={errors.dob?.message}>
            <input {...register("dob")} type="date" className={inputClass}
              max={new Date(new Date().setFullYear(new Date().getFullYear() - 10)).toISOString().split("T")[0]}
            />
          </Field>
          <Field label="Gender" error={errors.gender?.message}>
            <select {...register("gender")} className={inputClass}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Height (cm)" error={errors.height?.message}>
            <input {...register("height")} type="number" className={inputClass} />
          </Field>
          <Field label="Weight (kg)" error={errors.weight?.message}>
            <input {...register("weight")} type="number" className={inputClass} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Blood group" error={errors.bloodGroup?.message}>
            <select {...register("bloodGroup")} className={inputClass}>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </Field>
          <Field label="Fitness goal" error={errors.fitnessGoal?.message}>
            <select {...register("fitnessGoal")} className={inputClass}>
              <option value="weight_loss">Weight Loss</option>
              <option value="muscle_gain">Muscle Gain</option>
              <option value="general_fitness">General Fitness</option>
              <option value="sports_performance">Sports Performance</option>
              <option value="rehabilitation">Rehabilitation</option>
            </select>
          </Field>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="flex gap-3 mt-2">
          <button type="button" onClick={handleCancel}
            className="flex-1 py-2.5 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white transition disabled:opacity-60"
            style={{ backgroundColor: gymConfig.brand.primary }}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
