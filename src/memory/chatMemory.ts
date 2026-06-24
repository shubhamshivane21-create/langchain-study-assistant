// src/memory/chatMemory.ts
// Demonstrates manual conversation memory using MessagesPlaceholder.
//
// Concepts shown:
//   - HumanMessage / AIMessage
//   - MessagesPlaceholder — injects history into prompt
//   - Managing conversation state across turns

import {
  HumanMessage,
  AIMessage,
  BaseMessage,
} from "@langchain/core/messages";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { llm } from "../llm";

// ── Conversation History ──────────────────────────────────────────────────────
// Simple in-memory array that acts as the conversation buffer.
const conversationHistory: BaseMessage[] = [];

// ── Memory-aware Prompt ───────────────────────────────────────────────────────
// MessagesPlaceholder("history") injects all past messages into the prompt.
const memoryPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are AceIQ — a friendly, encouraging AI study tutor.
Remember everything from our conversation so far.
Build on previous answers. If a student mentions a subject earlier, refer back to it.
Keep answers focused and motivating.`,
  ],
  new MessagesPlaceholder("history"),   // ← past messages injected here
  ["human", "{input}"],
]);

const memoryChain = memoryPrompt.pipe(llm).pipe(new StringOutputParser());

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Send a message and get a reply. History is maintained automatically.
 */
export async function chatWithMemory(userInput: string): Promise<string> {
  const response = await memoryChain.invoke({
    history: conversationHistory,
    input: userInput,
  });

  // Append both turns to history so next call sees full context
  conversationHistory.push(new HumanMessage(userInput));
  conversationHistory.push(new AIMessage(response));

  return response;
}

/** Returns the full conversation history. */
export function getHistory(): BaseMessage[] {
  return [...conversationHistory];
}

/** Resets conversation — fresh start. */
export function clearHistory(): void {
  conversationHistory.length = 0;
  console.log("🗑️  Conversation history cleared.\n");
}

/** Prints the conversation history in a readable format. */
export function printHistory(): void {
  if (conversationHistory.length === 0) {
    console.log("📭  No history yet.\n");
    return;
  }
  console.log("\n📜  Conversation History:");
  console.log("─".repeat(50));
  conversationHistory.forEach((msg, i) => {
    const role = msg instanceof HumanMessage ? "👤 You" : "🤖 AceIQ";
    const content =
      typeof msg.content === "string"
        ? msg.content
        : JSON.stringify(msg.content);
    console.log(`[${i + 1}] ${role}: ${content.slice(0, 120)}...`);
  });
  console.log("─".repeat(50) + "\n");
}

// ── Demo ─────────────────────────────────────────────────────────────────────

async function runMemoryDemo() {
  console.log("═".repeat(55));
  console.log("  🧠  MEMORY DEMO — Conversation History in Action");
  console.log("═".repeat(55) + "\n");

  // Simulate a real student study session
  const conversation = [
    "Hi! I'm preparing for my Data Structures exam tomorrow.",
    "I'm struggling with graphs. Can you explain BFS simply?",
    "OK! So what's the main difference between BFS and DFS?",
    "Which one is better for finding the shortest path in an unweighted graph?",
    "Can you give me a quick recap of what we discussed so far?",
  ];

  for (const message of conversation) {
    console.log(`👤  Student: ${message}`);
    const reply = await chatWithMemory(message);
    console.log(`🤖  AceIQ:   ${reply}`);
    console.log("─".repeat(55));
  }

  console.log(
    `\n📊  Total messages in history: ${conversationHistory.length} (${
      conversationHistory.length / 2
    } turns)\n`
  );

  // Show that it remembers context
  console.log("🔍  Testing memory — asking about earlier context...\n");
  const contextTest = await chatWithMemory(
    "Which specific data structures exam topic did I mention at the start?"
  );
  console.log(`👤  Student: Which topic did I mention at the start?`);
  console.log(`🤖  AceIQ:   ${contextTest}`);

  console.log("\n" + "═".repeat(55));
  console.log("✅  Memory demo complete! Check LangSmith for traces.");
  console.log("═".repeat(55) + "\n");
}

if (require.main === module) {
  runMemoryDemo().catch(console.error);
}
