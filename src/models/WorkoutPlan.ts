import mongoose, { Schema, Document } from "mongoose";

export const DAYS = [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
] as const;

export type Day = (typeof DAYS)[number];

export interface IWorkoutPlan extends Document {
  clerkId: string;
  day: Day;
  name: string;       // e.g. "Push Day", "Leg Day"
  exercises: string[];
}

const WorkoutPlanSchema = new Schema<IWorkoutPlan>(
  {
    clerkId:   { type: String, required: true },
    day:       { type: String, required: true, enum: DAYS },
    name:      { type: String, default: "" },
    exercises: [{ type: String }],
  },
  { timestamps: true }
);

WorkoutPlanSchema.index({ clerkId: 1, day: 1 }, { unique: true });

export const WorkoutPlan =
  mongoose.models.WorkoutPlan ||
  mongoose.model<IWorkoutPlan>("WorkoutPlan", WorkoutPlanSchema);
