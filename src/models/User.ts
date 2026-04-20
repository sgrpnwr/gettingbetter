import mongoose, { Schema, Document } from "mongoose";

/**
 * TypeScript interface — describes the shape of a user document.
 * `Document` adds Mongoose internals like _id, save(), etc.
 */
export interface IUser extends Document {
  clerkId: string;         // links this record to the Clerk auth user
  firstName: string;
  lastName: string;
  dob: Date;                 // date of birth — age is calculated from this
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  height: number;          // in cm
  weight: number;          // in kg
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  fitnessGoal: "weight_loss" | "muscle_gain" | "general_fitness" | "sports_performance" | "rehabilitation";
  referral: {
    type: "person" | "instagram" | "facebook" | "others";
    name?: string;         // only filled when type is "person"
  };
  profileComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    clerkId:    { type: String, required: true, unique: true },
    firstName:  { type: String, required: true },
    lastName:   { type: String, required: true },
    dob:        { type: Date, required: true },
    gender:     { type: String, required: true, enum: ["male", "female", "other", "prefer_not_to_say"] },
    height:     { type: Number, required: true },
    weight:     { type: Number, required: true },
    bloodGroup: { type: String, required: true, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
    fitnessGoal:{ type: String, required: true, enum: ["weight_loss", "muscle_gain", "general_fitness", "sports_performance", "rehabilitation"] },
    referral: {
      type:  { type: String, required: true, enum: ["person", "instagram", "facebook", "others"] },
      name:  { type: String },
    },
    profileComplete: { type: Boolean, default: false },
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,
  }
);

/**
 * mongoose.models.User — if the model is already registered (hot reload),
 * reuse it. Otherwise create it fresh. Without this check, Next.js hot
 * reloads would throw "Cannot overwrite model once compiled".
 */
export const User = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
