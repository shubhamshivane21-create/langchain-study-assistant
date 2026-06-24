// src/agents/studyAgent.ts
// Manual tool-calling agent using llm.bindTools() — more reliable than createToolCallingAgent.
//
// Concepts shown:
//   - llm.bindTools()        — attaches tools to the LLM
//   - Manual ReAct loop      — Think → Tool call → Observe → Repeat → Final answer
//   - ToolMessage            — feeds tool results back to the LLM
//   - Conversation memory    — maintains chat history across turns

import { HumanMessage, AIMessage, ToolMessage, BaseMessage, SystemMessage } from "@langchain/core/messages";
import { llm } from "../llm";
import { allTools } from "../tools/studyTools";

// Bind all tools to the LLM — now it knows what tools are available
const llmWithTools = llm.bindTools(allTools);

// Build a tool lookup map for fast access by name
const toolMap = new Map(allTools.map((t) => [t.name, t]));

// System prompt for the agent
const SYSTEM_MESSAGE = new SystemMessage(
  `You are AceIQ — a smart, encouraging AI study assistant for engineering students.

Your capabilities (use the right tool when needed):
  • 🔢 calculator            — solve math, averages, percentages
  • 📅 get_current_datetime  — tell the time, help with scheduling
  • 📌 get_study_keywords    — key concepts to focus on for any topic
  • 🗓️  study_planner         — build a Pomodoro study schedule
  • 📊 exam_readiness_check  — assess how prepared a student is

Guidelines:
  - Always be encouraging and positive
  - Use tools when you need data — don't guess numbers
  - Keep explanations concise but complete
  - If a student seems stressed, acknowledge it before answering`
);

// Per-session conversation memory
const agentHistory: BaseMessage[] = [];

// ── Agent Loop ────────────────────────────────────────────────────────────────

/**
 * Runs the manual ReAct agent loop:
 *   1. Send messages to LLM (with tools bound)
 *   2. If LLM wants to call a tool → execute it → add result → repeat
 *   3. If no tool call → return final answer
 */
export async function runAgent(input: string): Promise<string> {
  // Build full message list: system + history + new user message
  const messages: BaseMessage[] = [
    SYSTEM_MESSAGE,
    ...agentHistory,
    new HumanMessage(input),
  ];

  let iterations = 0;
  const maxIterations = 6;

  while (iterations < maxIterations) {
    iterations++;

    // Call LLM (with tools available)
    const response = await llmWithTools.invoke(messages);
    messages.push(response);

    const toolCalls = response.tool_calls ?? [];

    // No tool calls → LLM gave a final answer
    if (toolCalls.length === 0) {
      const finalAnswer =
        typeof response.content === "string"
          ? response.content
          : JSON.stringify(response.content);

      // Save this turn to memory
      agentHistory.push(new HumanMessage(input));
      agentHistory.push(new AIMessage(finalAnswer));

      return finalAnswer;
    }

    // Execute each requested tool call
    for (const toolCall of toolCalls) {
      const tool = toolMap.get(toolCall.name);

      if (!tool) {
        const errMsg = `Tool "${toolCall.name}" not found.`;
        console.log(`  ⚠️  ${errMsg}`);
        messages.push(
          new ToolMessage({ content: errMsg, tool_call_id: toolCall.id ?? "" })
        );
        continue;
      }

      console.log(`\n  🔧  Using tool: ${toolCall.name}`);
      console.log(`      Args: ${JSON.stringify(toolCall.args)}`);

      try {
        const result = await tool.invoke(toolCall.args as Record<string, unknown>);
        const resultStr = typeof result === "string" ? result : JSON.stringify(result);

        console.log(`      Result: ${resultStr.slice(0, 120)}${resultStr.length > 120 ? "…" : ""}`);

        messages.push(
          new ToolMessage({
            content: resultStr,
            tool_call_id: toolCall.id ?? "",
          })
        );
      } catch (err) {
        const errMsg = `Tool error: ${err instanceof Error ? err.message : String(err)}`;
        messages.push(
          new ToolMessage({ content: errMsg, tool_call_id: toolCall.id ?? "" })
        );
      }
    }
  }

  return "I hit the maximum reasoning steps. Please try rephrasing your question.";
}

export function getAgentStats() {
  return { turns: agentHistory.length / 2 };
}

// ── Demo ─────────────────────────────────────────────────────────────────────

async function runAgentDemo() {
  console.log("═".repeat(60));
  console.log("  🤖  AGENT DEMO — Manual Tool-Calling Agent");
  console.log("═".repeat(60));

  const queries = [
    "What time is it right now?",
    "I have 90 minutes to study for my Algorithms exam. Make me a study plan.",
    "What key concepts should I focus on for graphs?",
    "My test scores are 85, 92, and 78. What's my average?",
    "I know 6 out of 10 graph concepts. Am I ready for the exam?",
  ];

  for (let i = 0; i < queries.length; i++) {
    console.log(`\n${"─".repeat(60)}`);
    console.log(`👤  Student [Q${i + 1}]: ${queries[i]}`);
    console.log("─".repeat(60));
    const answer = await runAgent(queries[i]);
    console.log(`\n🤖  AceIQ: ${answer}\n`);
  }

  console.log("═".repeat(60));
  console.log("✅  Agent demo complete! Check LangSmith for traces.");
  console.log("═".repeat(60) + "\n");
}

if (require.main === module) {
  runAgentDemo().catch(console.error);
}