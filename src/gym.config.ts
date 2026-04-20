/**
 * GYM CONFIG — White-label configuration
 *
 * This is the single file a gym owner edits to brand the app as their own.
 * Every screen, color, and piece of text that says "GettingBetter" comes from here.
 *
 * HOW THE SDK WORKS:
 *   - Fork this repo (or install it as a package)
 *   - Change the values below to match your gym
 *   - Deploy — your branded gym app is live
 */

export type GymConfig = {
  /** Gym's display name — shown on auth screens, header, emails */
  name: string;
  /** Short tagline shown on the sign-in / sign-up screens */
  tagline: string;
  /** One-liner description shown below the tagline on auth screens */
  subtitle: string;
  /** Path to logo in /public — e.g. "/logo.png" */
  logo: string;
  /** Brand colors used for buttons, highlights, accents */
  brand: {
    /** Primary action color — buttons, links */
    primary: string;
    /** Foreground text on primary background */
    primaryForeground: string;
  };
};

const gymConfig: GymConfig = {
  name: "Divine Studio",
  tagline: "Do it right with Gautam.",
  subtitle: "Track workouts, hit goals, stay consistent.",
  logo: "/logo.jpg",
  brand: {
    primary: "#1a6bbf",       // Divine Studio blue — picked from logo
    primaryForeground: "#fff",
  },
};

export default gymConfig;
