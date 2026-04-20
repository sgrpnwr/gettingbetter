import gymConfig from "@/gym.config";

export default function AboutPage() {
  return (
    <div className="max-w-2xl">
      <h2 className="text-xl font-bold text-zinc-900 mb-4">About {gymConfig.name}</h2>
      <p className="text-zinc-600 leading-relaxed mb-4">{gymConfig.tagline}</p>
      <p className="text-zinc-500 leading-relaxed">{gymConfig.subtitle}</p>
    </div>
  );
}
