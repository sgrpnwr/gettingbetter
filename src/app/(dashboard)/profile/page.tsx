"use client";

import DashboardProfileSection from "@/components/dashboard/ProfileSection";
import { useDashboardProfile } from "@/components/dashboard/DashboardLayout";

export default function ProfilePage() {
  const profile = useDashboardProfile();
  return <DashboardProfileSection profile={profile} />;
}
