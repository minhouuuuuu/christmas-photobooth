import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Says only whether sending by email is set up. Neither the key nor the address goes to the browser.
  // LYRICS: the lyrics file is there. Without it, the session shows the poses as before.
  env: { FEEDBACK_MAIL: process.env.RESEND_API_KEY && (process.env.FEEDBACK_EMAIL || process.env.AVIS_EMAIL) ? "yes" : "", LYRICS: existsSync("public/audio/lyrics.lrc") ? "yes" : "" },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
