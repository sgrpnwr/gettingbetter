import mongoose, { Schema, Document } from "mongoose";

export interface IStepsLog extends Document {
  clerkId: string;
  date: Date;
  steps: number;
}

const StepsLogSchema = new Schema<IStepsLog>(
  {
    clerkId: { type: String, required: true },
    date:    { type: Date, required: true },
    steps:   { type: Number, required: true },
  },
  { timestamps: true }
);

StepsLogSchema.index({ clerkId: 1, date: 1 }, { unique: true });

export const StepsLog =
  mongoose.models.StepsLog ||
  mongoose.model<IStepsLog>("StepsLog", StepsLogSchema);
