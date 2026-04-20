import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { WorkoutLog } from "@/models/WorkoutLog";

type LeanExercise = { name: string; sets: { reps: number; weight: number }[] };
type LeanLog = { _id: { toString(): string }; date: Date; exercises: LeanExercise[]; note?: string };

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const exercise = searchParams.get("exercise");

  await connectDB();

  if (exercise) {
    // Return full session data for this exercise (newest first)
    const logs = await WorkoutLog.find({ clerkId: userId, "exercises.name": exercise })
      .sort({ date: -1 })
      .lean<LeanLog[]>();

    const sessions = logs.map((log) => {
      const ex = log.exercises.find((e: LeanExercise) => e.name === exercise);
      return {
        date: log.date.toISOString(),
        sets: ex?.sets ?? [],
        note: log.note,
      };
    });

    // Chart data (oldest first) for progressive overload graph
    const chartData = [...sessions].reverse().map((s) => ({
      date: s.date,
      maxWeight: s.sets.length ? Math.max(...s.sets.map((x) => x.weight)) : 0,
      totalVolume: s.sets.reduce((sum, x) => sum + x.reps * x.weight, 0),
    }));

    return NextResponse.json({ sessions, chartData });
  }

  // Return 20 most recent sessions
  const logs = await WorkoutLog.find({ clerkId: userId })
    .sort({ date: -1 })
    .limit(20)
    .lean<LeanLog[]>();

  const serialized = logs.map((l) => ({
    _id: l._id.toString(),
    date: l.date.toISOString(),
    exercises: l.exercises,
    note: l.note,
  }));

  return NextResponse.json({ logs: serialized });
}

export async function DELETE(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await connectDB();
  await WorkoutLog.findOneAndDelete({ _id: id, clerkId: userId });
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  await connectDB();

  const log = await WorkoutLog.create({ ...body, clerkId: userId });
  return NextResponse.json(
    { _id: log._id.toString(), date: log.date.toISOString() },
    { status: 201 }
  );
}
