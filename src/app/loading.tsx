import gymConfig from "@/gym.config";

export default function AppLoading() {
  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center gap-3 px-4">
      <div
        className="h-12 w-12 rounded-full border-2 border-zinc-300 animate-spin"
        style={{ borderTopColor: gymConfig.brand.primary }}
      />
      <p className="text-base text-zinc-500">Loading {gymConfig.name}...</p>
    </div>
  );
}
