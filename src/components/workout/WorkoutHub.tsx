"use client";

import { useState } from "react";
import { Dumbbell, CalendarDays, Footprints } from "lucide-react";
import gymConfig from "@/gym.config";
import WorkoutLog from "./WorkoutLog";
import WorkoutPlans from "./WorkoutPlans";
import StepsTracker from "./StepsTracker";

const TABS = [
  { id: "log",   label: "Workout Log",   icon: Dumbbell },
  { id: "plans", label: "Workout Plans", icon: CalendarDays },
  { id: "steps", label: "Steps",         icon: Footprints },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function WorkoutHub() {
  const [active, setActive] = useState<TabId>("log");

  return (
    <div className="max-w-4xl w-full">
      {/* Tab bar */}
      <div className="grid grid-cols-3 gap-1 bg-zinc-100 rounded-xl p-1 mb-6">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all
                ${isActive ? "text-white shadow-sm" : "text-zinc-600 hover:text-zinc-900"}`}
              style={isActive ? { backgroundColor: gymConfig.brand.primary } : {}}
            >
              <Icon size={15} />
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {active === "log"   && <WorkoutLog />}
      {active === "plans" && <WorkoutPlans />}
      {active === "steps" && <StepsTracker />}
    </div>
  );
}
