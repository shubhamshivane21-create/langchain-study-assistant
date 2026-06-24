// src/index.ts
// AceIQ Study Assistant — Interactive CLI
// Combines chains, memory, and agent into one unified chat interface.

import * as readline from "readline";
import "./config"; // validates env vars on startup

import { chatWithMemory, clearHistory, getHistory } from "./memory/chatMemory";
import { runAgent } from "./agents/studyAgent";
import { explainChain, summaryChain } from "./chains/studyChain";

// ── CLI setup ─────────────────────────────────────────────────────────────────

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(prompt: string): Promise<string> {
  return new Promise((resolve) => rl.question(prompt, resolve));
}

// ── UI helpers ────────────────────────────────────────────────────────────────

function printBanner() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║           🎓  AceIQ — TypeScript Study Assistant          ║
║         LangChain + Groq (llama-3.3-70b) + LangSmith     ║
╠══════════════════════════════════════════════════════════╣
║  Commands                                                 ║
║  ─────────────────────────────────────────────────────   ║
║  agent    Switch to 🤖 Agent mode (tools + memory)        ║
║  chat     Switch to 💬 Simple chat mode (memory only)     ║
║  explain  Run the explain chain on a topic                ║
║  summary  Run the summary chain on custom text            ║
║  history  Print conversation history                      ║
║  clear    Clear conversation history                      ║
║  help     Show this menu                                  ║
║  exit     Quit                                            ║
╚══════════════════════════════════════════════════════════╝
`);
}

// ── Main loop ─────────────────────────────────────────────────────────────────

async function main() {
  printBanner();

  // Default to agent mode (most impressive for the demo)
  let mode: "agent" | "chat" = "agent";
  console.log(`🤖  Starting in AGENT mode. Type "help" for commands.\n`);

  while (true) {
    const raw = await ask(`[${mode}] You: `);
    const input = raw.trim();
    if (!input) continue;

    const cmd = input.toLowerCase();

    // ── Commands ──────────────────────────────────────────────────────────────
    if (cmd === "exit" || cmd === "quit") {
      console.log("\n👋  Goodbye! Good luck with your studies! 🎓\n");
      rl.close();
      break;
    }

    if (cmd === "help") {
      printBanner();
      continue;
    }

    if (cmd === "clear") {
      clearHistory();
      continue;
    }

    if (cmd === "history") {
      const hist = getHistory();
      if (hist.length === 0) {
        console.log("\n📭  No conversation history yet.\n");
      } else {
        console.log(`\n📜  History: ${hist.length} messages\n`);
        hist.forEach((m, i) => {
          const role = m._getType() === "human" ? "👤 You" : "🤖 AceIQ";
          const text =
            typeof m.content === "string"
              ? m.content.slice(0, 100)
              : "[complex content]";
          console.log(`  [${i + 1}] ${role}: ${text}${text.length >= 100 ? "…" : ""}`);
        });
        console.log();
      }
      continue;
    }

    if (cmd === "agent") {
      mode = "agent";
      console.log("✅  Switched to 🤖 AGENT mode (uses tools + memory)\n");
      continue;
    }

    if (cmd === "chat") {
      mode = "chat";
      console.log("✅  Switched to 💬 CHAT mode (memory only, no tools)\n");
      continue;
    }

    if (cmd === "explain") {
      const topic = (await ask("  Topic to explain: ")).trim();
      const level = (await ask("  Level [beginner/intermediate/advanced]: ")).trim() || "beginner";
      if (!topic) { console.log("  ⚠️  No topic entered.\n"); continue; }

      console.log("\n⏳  Generating explanation…\n");
      try {
        const result = await explainChain.invoke({ topic, level });
        console.log(`\n📚  AceIQ:\n${result}\n`);
      } catch (err: unknown) {
        console.error("❌  Chain error:", err instanceof Error ? err.message : err);
      }
      continue;
    }

    if (cmd === "summary") {
      console.log("  Paste your text (end with a blank line):");
      const lines: string[] = [];
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const line = await ask("");
        if (line.trim() === "") break;
        lines.push(line);
      }
      const content = lines.join("\n");
      if (!content) { console.log("  ⚠️  No text entered.\n"); continue; }

      console.log("\n⏳  Summarising…\n");
      try {
        const result = await summaryChain.invoke({ content });
        console.log(`\n📝  AceIQ Summary:\n${result}\n`);
      } catch (err: unknown) {
        console.error("❌  Chain error:", err instanceof Error ? err.message : err);
      }
      continue;
    }

    // ── Normal message — send to agent or chat ────────────────────────────────
    console.log("\n⏳  Thinking…\n");

    try {
      let response: string;

      if (mode === "agent") {
        response = await runAgent(input);
      } else {
        response = await chatWithMemory(input);
      }

      console.log(`\n🤖  AceIQ: ${response}\n`);

      if (mode === "chat") {
        const len = getHistory().length;
        console.log(`   (📊 ${len} messages in memory)\n`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`\n❌  Error: ${msg}\n`);
    }
  }
}

main();
