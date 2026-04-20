import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { StepsLog } from "@/models/StepsLog";

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const days = parseInt(searchParams.get("days") || "30");

  await connectDB();

  const since = new Date();
  since.setDate(since.getDate() - days + 1);
  since.setHours(0, 0, 0, 0);

  const logs = await StepsLog.find({ clerkId: userId, date: { $gte: since } })
    .sort({ date: 1 })
    .lean();

  const serialized = logs.map((l) => ({
    _id: l._id.toString(),
    date: l.date.toISOString(),
    steps: l.steps,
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
  await StepsLog.findOneAndDelete({ _id: id, clerkId: userId });
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { date, steps } = await request.json();
  await connectDB();

  const d = new Date(date);
  d.setHours(0, 0, 0, 0);

  const log = await StepsLog.findOneAndUpdate(
    { clerkId: userId, date: d },
    { steps },
    { upsert: true, new: true }
  ).lean();

  return NextResponse.json({ _id: log!._id.toString(), date: log!.date.toISOString(), steps: log!.steps });
}
