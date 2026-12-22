import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dit seulement si l'envoi par courriel est branché. Ni la clé ni l'adresse ne partent dans le navigateur.
  // PAROLES : le fichier de paroles est présent. Sans lui, la séance montre les poses comme avant.
  env: { AVIS_COURRIEL: process.env.RESEND_API_KEY && process.env.AVIS_EMAIL ? "oui" : "", PAROLES: existsSync("public/audio/paroles.lrc") ? "oui" : "" },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
