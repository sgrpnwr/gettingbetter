import Image from "next/image";
import gymConfig from "@/gym.config";

/**
 * AUTH LAYOUT — shared by /sign-in and /sign-up
 *
 * Split-screen design:
 *   Left  → brand panel (gym name, tagline, brand color)
 *   Right → Clerk's auth form
 *
 * When a different gym uses this SDK, they change gym.config.ts
 * and this layout automatically reflects their brand.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Left: brand panel */}
      <div
        className="hidden lg:flex flex-col justify-between w-1/2 p-12 text-white"
        style={{ backgroundColor: gymConfig.brand.primary }}
      >
        {/* Top: gym name only */}
        <p className="text-white/60 text-sm font-medium tracking-widest uppercase">
          {gymConfig.name}
        </p>

        {/* Center: logo + tagline */}
        <div className="flex flex-col items-center text-center gap-6">
          <Image
            src={gymConfig.logo}
            alt={gymConfig.name}
            width={160}
            height={160}
            className="rounded-full object-cover shadow-2xl"
          />
          <div>
            <p className="text-4xl font-bold leading-snug mb-2">
              {gymConfig.tagline}
            </p>
            <p className="text-white/70 text-lg">
              {gymConfig.subtitle}
            </p>
          </div>
        </div>

        {/* Bottom: copyright */}
        <p className="text-white/40 text-sm">
          © {new Date().getFullYear()} {gymConfig.name}
        </p>
      </div>

      {/* Right: auth form */}
      <div className="flex flex-1 items-center justify-center bg-zinc-50 px-4">
        {children}
      </div>
    </div>
  );
}
