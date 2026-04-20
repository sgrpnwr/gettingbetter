import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import type { ProfileData } from "@/components/dashboard/ProfileSection";

async function getRequiredProfile(): Promise<ProfileData> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");

  await connectDB();
  const profile = await User.findOne({ clerkId: user.id }).lean();

  if (!profile?.profileComplete || !profile.dob) {
    redirect("/onboarding");
  }

  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    dob: profile.dob.toISOString(),
    gender: profile.gender,
    height: profile.height,
    weight: profile.weight,
    bloodGroup: profile.bloodGroup,
    fitnessGoal: profile.fitnessGoal,
  };
}

export default async function AppDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getRequiredProfile();
  return <DashboardLayout profile={profile}>{children}</DashboardLayout>;
}
