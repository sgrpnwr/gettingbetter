import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import OnboardingForm from "@/components/onboarding/OnboardingForm";

/**
 * ONBOARDING PAGE — server component
 *
 * Before rendering the form, we check on the server:
 * - If the user already completed onboarding → redirect to /
 *   (no reason to see this page again)
 * - Otherwise → render the multi-step form
 */
export default async function OnboardingPage() {
  const user = await currentUser();
  if (!user) redirect("/sign-in");

  await connectDB();
  const profile = await User.findOne({ clerkId: user.id });

  if (profile?.profileComplete) redirect("/");

  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center px-4 py-12">
      <OnboardingForm />
    </div>
  );
}
