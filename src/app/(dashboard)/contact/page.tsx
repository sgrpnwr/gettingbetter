import gymConfig from "@/gym.config";

export default function ContactPage() {
  return (
    <div className="max-w-2xl">
      <h2 className="text-xl font-bold text-zinc-900 mb-4">Contact Us</h2>
      <p className="text-zinc-500">Get in touch with {gymConfig.name} for any queries or support.</p>
    </div>
  );
}
