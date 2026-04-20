import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { WorkoutPlan } from "@/models/WorkoutPlan";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await connectDB();
  const plans = await WorkoutPlan.find({ clerkId: userId }).lean();

  const serialized = plans.map((p) => ({
    _id: p._id.toString(),
    day: p.day,
    name: p.name,
    exercises: p.exercises,
  }));

  return NextResponse.json({ plans: serialized });
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  await connectDB();

  const plan = await WorkoutPlan.findOneAndUpdate(
    { clerkId: userId, day: body.day },
    { name: body.name, exercises: body.exercises, clerkId: userId },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({
    _id: plan!._id.toString(),
    day: plan!.day,
    name: plan!.name,
    exercises: plan!.exercises,
  });
}
