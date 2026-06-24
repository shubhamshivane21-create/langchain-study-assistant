// src/agents/studyAgent.ts
// Demonstrates a LangChain tool-calling agent with conversation memory.
//
// Concepts shown:
//   - createToolCallingAgent()   — agent that can pick & call tools
//   - AgentExecutor              — runs the agent loop (think → act → observe → repeat)
//   - verbose: true              — prints each reasoning step (mirrors LangSmith traces)
//   - Chat history               — agent remembers previous turns

import { createToolCallingAgent, AgentExecutor } from "langchain/agents";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import { HumanMessage, AIMessage, BaseMessage } from "@langchain/core/messages";
import { llm } from "../llm";
import { allTools } from "../tools/studyTools";

// ── Agent Prompt ──────────────────────────────────────────────────────────────
// agent_scratchpad is where the agent writes its intermediate reasoning steps.
// LangSmith records each step so you can see the full thought process.

const agentPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are AceIQ — a smart, encouraging AI study assistant for engineering students.

Your capabilities (use the right tool when needed):
  • 🔢 calculator         — solve math, averages, percentages
  • 📅 get_current_datetime — tell the time, help with scheduling
  • 📌 get_study_keywords  — key concepts to focus on for any topic
  • 🗓️  study_planner       — build a Pomodoro study schedule
  • 📊 exam_readiness_check — assess how prepared a student is

Guidelines:
  - Always be encouraging and positive
  - Use tools when you need data — don't guess numbers
  - Keep explanations concise but complete
  - If a student seems stressed, acknowledge it before answering`,
  ],
  new MessagesPlaceholder("chat_history"),
  ["human", "{input}"],
  new MessagesPlaceholder("agent_scratchpad"), // ← agent's reasoning goes here
]);

// ── Agent + Executor ──────────────────────────────────────────────────────────

const agent = createToolCallingAgent({
  llm,
  tools: allTools,
  prompt: agentPrompt,
});

/**
 * AgentExecutor runs the ReAct loop:
 *   Think → Pick tool → Call tool → Observe result → Think again → Final answer
 *
 * verbose: true  — logs each step to the console AND to LangSmith
 * maxIterations  — safety cap on the loop (prevents infinite loops)
 */
const agentExecutor = new AgentExecutor({
  agent,
  tools: allTools,
  verbose: true,       // Set false to hide step-by-step logs
  maxIterations: 6,
  returnIntermediateSteps: true, // Exposes tool calls in the result object
});

// Per-session conversation memory
const agentHistory: BaseMessage[] = [];

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Run the agent with the given input.
 * Returns the final answer string.
 */
export async function runAgent(input: string): Promise<string> {
  const result = await agentExecutor.invoke({
    input,
    chat_history: agentHistory,
  });

  // Update memory with this turn
  agentHistory.push(new HumanMessage(input));
  agentHistory.push(new AIMessage(result.output as string));

  return result.output as string;
}

/** How many tool calls were made in the last session */
export function getAgentStats() {
  return {
    historyLength: agentHistory.length,
    turns: agentHistory.length / 2,
  };
}

// ── Demo ─────────────────────────────────────────────────────────────────────

async function runAgentDemo() {
  console.log("═".repeat(60));
  console.log("  🤖  AGENT DEMO — Tool-Calling Agent with Memory");
  console.log("  📡  LangSmith traces every step in real time");
  console.log("═".repeat(60));

  const queries = [
    // Tool: get_current_datetime
    "What time is it right now?",

    // Tool: study_planner
    "I have 90 minutes to study for my Algorithms exam. Make me a study plan.",

    // Tool: get_study_keywords
    "What key concepts should I focus on for graphs?",

    // Tool: calculator
    "My test scores are 85, 92, and 78. What's my average?",

    // Tool: exam_readiness_check  (uses context from previous message)
    "I know 6 out of 10 graph concepts. Am I ready for the exam?",

    // No tool needed — just LLM reasoning + memory
    "Give me a quick summary of everything we discussed today.",
  ];

  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    console.log(`\n${"─".repeat(60)}`);
    console.log(`👤  Student [Q${i + 1}]: ${q}`);
    console.log("─".repeat(60));

    try {
      const answer = await runAgent(q);
      console.log(`\n🤖  AceIQ: ${answer}\n`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`❌  Error: ${msg}`);
    }
  }

  const stats = getAgentStats();
  console.log("═".repeat(60));
  console.log(`📊  Session stats: ${stats.turns} turns | ${stats.historyLength} messages in memory`);
  console.log("✅  Agent demo complete! Open LangSmith to see the traces.");
  console.log("═".repeat(60) + "\n");
}

if (require.main === module) {
  runAgentDemo().catch(console.error);
}
