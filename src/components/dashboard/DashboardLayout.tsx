"use client";

import { createContext, useContext, useMemo, useState } from "react";
import Image from "next/image";
import { Menu } from "lucide-react";

import Sidebar from "./Sidebar";
import { type ProfileData } from "./ProfileSection";
import gymConfig from "@/gym.config";

type Props = {
  profile: ProfileData;
  children: React.ReactNode;
};

const DashboardProfileContext = createContext<ProfileData | null>(null);

export function useDashboardProfile() {
  const context = useContext(DashboardProfileContext);
  if (!context) {
    throw new Error("useDashboardProfile must be used within DashboardLayout");
  }
  return context;
}


export default function DashboardLayout({ profile, children }: Props) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const userInitial = profile.firstName?.charAt(0).toUpperCase() ?? "";

  const contextValue = useMemo(() => profile, [profile]);

  return (
    <DashboardProfileContext.Provider value={contextValue}>
      <div className="flex flex-col md:flex-row min-h-screen bg-zinc-50">
        {/* Sidebar (always visible on desktop) */}
        <Sidebar className="hidden md:block" />

        {/* Top bar for mobile */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-zinc-200 bg-white">
          <div className="flex items-center gap-2">
            <Image
              src={gymConfig.logo}
              alt={gymConfig.name}
              width={24}
              height={24}
              className="rounded-full object-cover"
            />
            <span className="font-bold text-zinc-900 text-sm">{gymConfig.name}</span>
          </div>
          <button
            className="w-10 h-10 flex items-center justify-center bg-zinc-200 rounded-full text-zinc-700"
            aria-label="Toggle menu"
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            {userInitial || <Menu size={18} />}
          </button>
        </div>

        {/* Sidebar (toggleable on mobile) */}
        {isSidebarOpen && <Sidebar onNavigate={() => setSidebarOpen(false)} className="md:hidden" />}

        {/* Main content */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </DashboardProfileContext.Provider>
  );
}
