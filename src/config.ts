// src/config.ts
// Loads and validates all environment variables for the project.

import * as dotenv from "dotenv";
dotenv.config();

export const config = {
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  groqModel: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",

  // LangSmith settings — set LANGCHAIN_TRACING_V2=true in .env to enable tracing
  langsmithApiKey: process.env.LANGCHAIN_API_KEY ?? "",
  langsmithProject: process.env.LANGCHAIN_PROJECT ?? "aceiq-study-assistant",
  tracingEnabled: process.env.LANGCHAIN_TRACING_V2 === "true",
};

// ── Validation ──────────────────────────────────────────────────────────────
if (!config.groqApiKey) {
  console.error("\n❌  GROQ_API_KEY is missing.");
  console.error("    Copy .env.example → .env and add your key.\n");
  process.exit(1);
}

if (config.tracingEnabled && !config.langsmithApiKey) {
  console.warn(
    "\n⚠️   LANGCHAIN_TRACING_V2=true but LANGCHAIN_API_KEY is missing."
  );
  console.warn(
    "    LangSmith tracing will be disabled. Get a key at https://smith.langchain.com\n"
  );
}

console.log(
  `✅  Config loaded | Model: ${config.groqModel} | LangSmith: ${
    config.tracingEnabled ? "ON ✨" : "OFF"
  }\n`
);
