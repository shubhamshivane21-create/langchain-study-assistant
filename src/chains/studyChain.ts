// src/chains/studyChain.ts
// Demonstrates LangChain Expression Language (LCEL) chains and prompt templates.
//
// Concepts shown:
//   - ChatPromptTemplate.fromMessages()
//   - StringOutputParser
//   - Chaining with the pipe operator:  prompt | llm | parser

import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { llm } from "../llm";

// ── 1. Explain Chain ─────────────────────────────────────────────────────────
// Takes a topic + difficulty level, returns a clear explanation.

const explainPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are AceIQ, an expert study assistant.
Explain topics clearly and concisely. Match the explanation difficulty to the level provided.
Use simple analogies for beginners. Include a short example where helpful.`,
  ],
  ["human", "Topic: {topic}\nDifficulty level: {level}\n\nPlease explain this topic."],
]);

/**
 * explainChain — pipe operator chains prompt → LLM → string parser
 * This is LCEL (LangChain Expression Language) style.
 */
export const explainChain = explainPrompt
  .pipe(llm)
  .pipe(new StringOutputParser());

// ── 2. Summary Chain ─────────────────────────────────────────────────────────
// Summarizes a block of text into bullet points for a student.

const summaryPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are AceIQ. Summarize educational content into clear, numbered bullet points.
Keep each point under 20 words. Focus on key concepts a student should remember.`,
  ],
  ["human", "Summarize this content:\n\n{content}"],
]);

export const summaryChain = summaryPrompt
  .pipe(llm)
  .pipe(new StringOutputParser());

// ── 3. Quiz Generator Chain ───────────────────────────────────────────────────
// Generates practice MCQ questions on a topic.

const quizPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    "You are AceIQ. Generate exactly {count} multiple-choice questions on the given topic. Format: Q1. question\nA) ... B) ... C) ... D) ...\nAnswer: X",
  ],
  ["human", "Topic: {topic}\nDifficulty: {level}"],
]);

export const quizChain = quizPrompt
  .pipe(llm)
  .pipe(new StringOutputParser());

// ── Demo ─────────────────────────────────────────────────────────────────────

async function runChainDemo() {
  console.log("═".repeat(55));
  console.log("  🔗  CHAIN DEMO — Prompt Templates + LCEL Chains");
  console.log("═".repeat(55));

  // Demo 1: explain chain
  console.log("\n📚  Explain Chain → 'Binary Search Trees' (beginner)\n");
  const explanation = await explainChain.invoke({
    topic: "Binary Search Trees",
    level: "beginner",
  });
  console.log(explanation);

  // Demo 2: summary chain
  console.log("\n" + "─".repeat(55));
  console.log("\n📝  Summary Chain → Summarize a paragraph\n");
  const summary = await summaryChain.invoke({
    content: `Machine learning is a subset of artificial intelligence that enables systems 
to learn and improve from experience without being explicitly programmed. It focuses on 
developing computer programs that can access data and use it to learn for themselves. 
The process begins with observations or data, such as examples, direct experience, or 
instruction. The primary aim is to allow computers to learn automatically without human 
intervention or assistance. Common algorithms include linear regression, decision trees, 
random forests, neural networks, and support vector machines.`,
  });
  console.log(summary);

  // Demo 3: quiz chain
  console.log("\n" + "─".repeat(55));
  console.log("\n📋  Quiz Chain → 3 MCQs on JavaScript closures\n");
  const quiz = await quizChain.invoke({
    topic: "JavaScript Closures",
    level: "intermediate",
    count: "3",
  });
  console.log(quiz);

  console.log("\n" + "═".repeat(55));
  console.log("✅  Chain demo complete! Check LangSmith for traces.");
  console.log("═".repeat(55) + "\n");
}

// Run when executed directly: ts-node src/chains/studyChain.ts
if (require.main === module) {
  runChainDemo().catch(console.error);
}
