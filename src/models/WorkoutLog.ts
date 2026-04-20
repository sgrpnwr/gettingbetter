import mongoose, { Schema, Document } from "mongoose";

interface ISet {
  reps: number;
  weight: number; // kg
}

interface IExercise {
  name: string;
  sets: ISet[];
}

export interface IWorkoutLog extends Document {
  clerkId: string;
  date: Date;
  exercises: IExercise[];
  note?: string;
}

const SetSchema = new Schema<ISet>(
  { reps: { type: Number, required: true }, weight: { type: Number, required: true } },
  { _id: false }
);

const ExerciseSchema = new Schema<IExercise>(
  { name: { type: String, required: true }, sets: [SetSchema] },
  { _id: false }
);

const WorkoutLogSchema = new Schema<IWorkoutLog>(
  {
    clerkId:    { type: String, required: true, index: true },
    date:       { type: Date, required: true },
    exercises:  [ExerciseSchema],
    note:       { type: String },
  },
  { timestamps: true }
);

export const WorkoutLog =
  mongoose.models.WorkoutLog ||
  mongoose.model<IWorkoutLog>("WorkoutLog", WorkoutLogSchema);
