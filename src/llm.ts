// src/llm.ts
// Single shared ChatGroq instance used across chains, memory, and agents.

import { ChatGroq } from "@langchain/groq";
import { config } from "./config";

/**
 * ChatGroq wraps the Groq API with the LangChain chat model interface.
 * Using llama-3.3-70b-versatile — Groq's fastest large free model.
 */
export const llm = new ChatGroq({
  apiKey: config.groqApiKey,
  model: config.groqModel,
  temperature: 0.7,     // Balanced creativity vs accuracy
  maxTokens: 1024,
});
