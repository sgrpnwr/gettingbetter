"use client";

import { SignIn, useAuth } from "@clerk/nextjs";
import gymConfig from "@/gym.config";

export default function SignInPage() {
  const { isLoaded } = useAuth();

  return (
    <div className="w-full min-h-dvh md:min-h-0 flex flex-col items-center justify-center gap-4 px-4">
      {/* Gym branding (mobile only) */}
      <div className="flex flex-col items-center gap-2 mb-4 md:hidden">
        <img
          src={gymConfig.logo}
          alt={gymConfig.name}
          className="w-20 h-20 rounded-full object-cover"
        />
        <span className="font-bold text-zinc-900 text-lg">{gymConfig.name}</span>
      </div>

      {!isLoaded ? (
        <div className="flex flex-col items-center gap-3 py-8">
          <div
            className="h-12 w-12 rounded-full border-2 border-zinc-300 animate-spin"
            style={{ borderTopColor: gymConfig.brand.primary }}
          />
          <p className="text-base text-zinc-500">Loading...</p>
        </div>
      ) : (
        <>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-900">Sign in</h1>
            <p className="text-zinc-500 text-sm mt-1">Welcome back! Please sign in to continue.</p>
          </div>
          <div className="auth-clerk-wrap">
            <SignIn />
          </div>
        </>
      )}
    </div>
  );
}
