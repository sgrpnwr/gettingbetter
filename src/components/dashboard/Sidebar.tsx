"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  User,
  Dumbbell,
  Info,
  Phone,
  LogOut,
} from "lucide-react";
import gymConfig from "@/gym.config";
import Image from "next/image";

const NAV_ITEMS: { href: string; label: string; icon: React.ElementType }[] = [
  { href: "/profile",   label: "Profile",         icon: User },
  { href: "/",          label: "Workout History", icon: Dumbbell },
  { href: "/about",     label: "About Us",        icon: Info },
  { href: "/contact",   label: "Contact",         icon: Phone },
];

type Props = {
  onNavigate?: () => void;
  className?: string; // Added className prop to support dynamic styling
};

export default function Sidebar({ onNavigate, className }: Props) {
  const { signOut } = useClerk();
  const router = useRouter();
  const pathname = usePathname();

  async function handleLogout() {
    await signOut();
    router.push("/sign-in");
  }

  return (
    <aside className={`flex flex-col w-full md:w-64 bg-white border-r border-zinc-100 px-4 py-6 shrink-0 ${className}`}>
      {/* Gym branding (added to top of left panel) */}
      <div className="flex items-center gap-3 px-2 mb-8">
        <Image
          src={gymConfig.logo}
          alt={gymConfig.name}
          width={36}
          height={36}
          className="rounded-full object-cover"
        />
        <span className="font-bold text-zinc-900 text-sm">{gymConfig.name}</span>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 flex-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left w-full
                ${isActive
                  ? "text-white"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                }`}
              style={isActive ? { backgroundColor: gymConfig.brand.primary } : {}}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout at bottom */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-500 hover:bg-red-50 hover:text-red-600 transition-colors w-full mt-2"
      >
        <LogOut size={17} />
        Logout
      </button>
    </aside>
  );
}
