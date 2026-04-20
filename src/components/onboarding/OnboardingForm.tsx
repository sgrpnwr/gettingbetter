"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "next/navigation";
import gymConfig from "@/gym.config";
import { onboardingSchema, type OnboardingFormValues } from "./validations";

// ─── Step config ──────────────────────────────────────────────────────────────
// Each step declares which fields it owns — used to validate only those
// fields when the user clicks "Next", not the entire form at once.

const STEPS = [
  {
    title: "Personal Details",
    subtitle: "Tell us a bit about yourself",
    fields: ["firstName", "lastName", "dob", "gender"] as (keyof OnboardingFormValues)[],
  },
  {
    title: "Physical Stats",
    subtitle: "Helps us tailor your training plan",
    fields: ["height", "weight", "bloodGroup", "fitnessGoal"] as (keyof OnboardingFormValues)[],
  },
  {
    title: "How did you find us?",
    subtitle: "We'd love to know",
    fields: ["referralType", "referralName"] as (keyof OnboardingFormValues)[],
  },
];

// ─── Small reusable field wrapper ─────────────────────────────────────────────
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-zinc-700">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-0.5">{error}</p>}
    </div>
  );
}

const inputClass =
  "w-full border border-zinc-300 rounded-lg px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:border-transparent transition";

// ─── Main component ───────────────────────────────────────────────────────────
export default function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [stepTouched, setStepTouched] = useState(false); // has the user tried to advance this step?
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const form = useForm<OnboardingFormValues>({
    resolver: yupResolver(onboardingSchema),
    // "onSubmit" — errors only show after trigger() or handleSubmit() is explicitly called.
    // Prevents yupResolver's full-schema validation from bleeding future-step errors
    // into the current step when the user clicks Next.
    mode: "onSubmit",
    defaultValues: {
      firstName: "", lastName: "", dob: undefined, gender: undefined,
      bloodGroup: undefined, fitnessGoal: undefined,
      referralType: undefined, referralName: "",
    },
  });

  const { register, handleSubmit, trigger, watch, clearErrors, formState: { errors } } = form;

  const referralType = watch("referralType");
  const currentStep = STEPS[step];
  const isLastStep = step === STEPS.length - 1;

  // Only surface errors that belong to the CURRENT step's fields.
  // yupResolver validates the entire schema on every trigger() call, which
  // populates errors for future steps. This ensures we never show an error
  // for a field the user hasn't reached yet.
  function err(field: keyof OnboardingFormValues): string | undefined {
    return currentStep.fields.includes(field) ? errors[field]?.message : undefined;
  }

  // Validate only current step's fields, then advance.
  // clearErrors() wipes the error state so the next step starts clean —
  // yupResolver validates the whole schema on every trigger() call and
  // would otherwise pre-populate errors for fields the user hasn't seen yet.
  async function handleNext() {
    const valid = await trigger(currentStep.fields);
    if (valid) {
      clearErrors();
      setStep((s) => s + 1);
    }
  }

  // Called only on the last step — submits everything
  async function onSubmit(values: OnboardingFormValues) {
    setSubmitting(true);
    setServerError("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName:   values.firstName,
          lastName:    values.lastName,
          dob:         values.dob,
          gender:      values.gender,
          height:      values.height,
          weight:      values.weight,
          bloodGroup:  values.bloodGroup,
          fitnessGoal: values.fitnessGoal,
          referral: {
            type: values.referralType,
            name: values.referralType === "person" ? values.referralName : undefined,
          },
        }),
      });

      if (!res.ok) throw new Error("Failed to save profile");
      router.push("/");
      router.refresh(); // tells Next.js to re-fetch server data on the home page
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      {/* Header */}
      <div className="text-center mb-8">
        <p className="text-sm font-semibold tracking-widest uppercase mb-1" style={{ color: gymConfig.brand.primary }}>
          {gymConfig.name}
        </p>
        <h1 className="text-2xl font-bold text-zinc-900">Complete your profile</h1>
        <p className="text-zinc-500 text-sm mt-1">Step {step + 1} of {STEPS.length}</p>
      </div>

      {/* Progress bar */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((s, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="h-1.5 w-full rounded-full transition-colors duration-300"
              style={{ backgroundColor: i <= step ? gymConfig.brand.primary : "#e4e4e7" }}
            />
            <span className={`text-xs ${i === step ? "font-semibold text-zinc-800" : "text-zinc-400"}`}>
              {s.title}
            </span>
          </div>
        ))}
      </div>

      {/* Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-zinc-900">{currentStep.title}</h2>
          <p className="text-sm text-zinc-500">{currentStep.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">

          {/* ── Step 1: Personal Details ── */}
          {step === 0 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="First name" error={err("firstName")}>
                  <input {...register("firstName")} placeholder="Sagar" className={inputClass} />
                </Field>
                <Field label="Last name" error={err("lastName")}>
                  <input {...register("lastName")} placeholder="Panwar" className={inputClass} />
                </Field>
              </div>
              <Field label="Date of birth" error={err("dob")}>
                <input {...register("dob")} type="date" className={inputClass}
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 10)).toISOString().split("T")[0]}
                />
              </Field>
              <Field label="Gender" error={err("gender")}>
                <select {...register("gender")} className={inputClass}>
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </Field>
            </>
          )}

          {/* ── Step 2: Physical Stats ── */}
          {step === 1 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Height (cm)" error={err("height")}>
                  <input {...register("height")} type="number" placeholder="175" className={inputClass} />
                </Field>
                <Field label="Weight (kg)" error={err("weight")}>
                  <input {...register("weight")} type="number" placeholder="70" className={inputClass} />
                </Field>
              </div>
              <Field label="Blood group" error={err("bloodGroup")}>
                <select {...register("bloodGroup")} className={inputClass}>
                  <option value="">Select blood group</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </Field>
              <Field label="Fitness goal" error={err("fitnessGoal")}>
                <select {...register("fitnessGoal")} className={inputClass}>
                  <option value="">Select your goal</option>
                  <option value="weight_loss">Weight Loss</option>
                  <option value="muscle_gain">Muscle Gain</option>
                  <option value="general_fitness">General Fitness</option>
                  <option value="sports_performance">Sports Performance</option>
                  <option value="rehabilitation">Rehabilitation</option>
                </select>
              </Field>
            </>
          )}

          {/* ── Step 3: Referral ── */}
          {step === 2 && (
            <>
              <Field label="How did you find us?" error={err("referralType")}>
                <select {...register("referralType")} className={inputClass}>
                  <option value="">Select an option</option>
                  <option value="person">Referred by someone</option>
                  <option value="instagram">Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="others">Others</option>
                </select>
              </Field>

              {/* Only shown when "Referred by someone" is selected */}
              {referralType === "person" && (
                <Field label="Their name" error={err("referralName")}>
                  <input {...register("referralName")} placeholder="Enter their name" className={inputClass} />
                </Field>
              )}
            </>
          )}

          {serverError && (
            <p className="text-red-500 text-sm text-center">{serverError}</p>
          )}

          {/* Navigation buttons */}
          <div className="flex gap-3 mt-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="flex-1 py-2.5 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
              >
                Back
              </button>
            )}
            {isLastStep ? (
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white transition disabled:opacity-60"
                style={{ backgroundColor: gymConfig.brand.primary }}
              >
                {submitting ? "Saving..." : "Complete setup"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white transition"
                style={{ backgroundColor: gymConfig.brand.primary }}
              >
                Next
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
