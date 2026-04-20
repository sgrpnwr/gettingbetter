import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";

/**
 * POST /api/user/profile
 * Saves the onboarding form data for the currently logged-in user.
 *
 * `findOneAndUpdate` with `upsert: true` means:
 *   - If a user doc exists for this clerkId → update it
 *   - If not → create it
 * This is safe to call multiple times (idempotent).
 */
export async function POST(request: Request) {
  const { userId } = await auth();

  // auth() returns null if user is not signed in
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  await connectDB();

  await User.findOneAndUpdate(
    { clerkId: userId },
    { ...body, clerkId: userId, profileComplete: true },
    { upsert: true, new: true }
  );

  return NextResponse.json({ success: true });
}

/**
 * GET /api/user/profile
 * Returns the profile of the currently logged-in user.
 */
export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const user = await User.findOne({ clerkId: userId });
  return NextResponse.json({ user });
}
