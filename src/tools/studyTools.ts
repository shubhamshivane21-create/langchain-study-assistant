// src/tools/studyTools.ts
// Custom tools the AI agent can call to assist students.
//
// Concepts shown:
//   - tool() from @langchain/core/tools
//   - Zod schema validation for tool inputs
//   - Agent decides WHEN and HOW to call each tool

import { tool } from "@langchain/core/tools";
import { z } from "zod";

// ── Tool 1: Math Calculator ────────────────────────────────────────────────────
// Agent uses this whenever a student asks to calculate something.

export const calculatorTool = tool(
  async ({ expression }) => {
    try {
      // eslint-disable-next-line no-new-func
      const result = new Function(`"use strict"; return (${expression})`)();
      return `🔢 ${expression} = ${result}`;
    } catch {
      return `❌ Could not evaluate "${expression}". Use valid JS math (e.g., "2 + 2", "Math.sqrt(16)").`;
    }
  },
  {
    name: "calculator",
    description:
      "Evaluates mathematical expressions. Use for any numeric calculations — averages, percentages, formulas, etc.",
    schema: z.object({
      expression: z
        .string()
        .describe(
          'A valid JavaScript math expression. Examples: "85 + 92 + 78", "(85 + 92 + 78) / 3", "Math.pow(2, 10)"'
        ),
    }),
  }
);

// ── Tool 2: Current Date & Time ────────────────────────────────────────────────
// Useful for time-sensitive questions or scheduling study sessions.

export const dateTool = tool(
  async () => {
    const now = new Date();
    const ist = now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
    const day = now.toLocaleDateString("en-IN", {
      weekday: "long",
      timeZone: "Asia/Kolkata",
    });
    return `📅 Current time: ${ist} IST (${day})`;
  },
  {
    name: "get_current_datetime",
    description:
      "Returns the current date and time in IST. Use when the student asks about the current time or when scheduling study plans.",
    schema: z.object({}),
  }
);

// ── Tool 3: Study Keywords Finder ─────────────────────────────────────────────
// Gives a student the key concepts to focus on for a topic.

export const keywordsTool = tool(
  async ({ topic }) => {
    const keywordMap: Record<string, string[]> = {
      arrays: [
        "indexing (O1 access)",
        "traversal",
        "sorting",
        "binary search",
        "two-pointer technique",
        "dynamic arrays",
      ],
      "linked list": [
        "nodes & pointers",
        "singly vs doubly linked",
        "head/tail",
        "insertion/deletion O(1)",
        "traversal O(n)",
        "reverse a list",
      ],
      trees: [
        "root, leaf, height",
        "BST (Binary Search Tree)",
        "AVL trees",
        "inorder/preorder/postorder traversal",
        "BFS vs DFS",
        "lowest common ancestor",
      ],
      graphs: [
        "vertices & edges",
        "adjacency list vs matrix",
        "BFS (shortest path)",
        "DFS (cycle detection)",
        "Dijkstra's algorithm",
        "topological sort",
        "connected components",
      ],
      sorting: [
        "bubble sort O(n²)",
        "merge sort O(n log n)",
        "quick sort O(n log n) avg",
        "heap sort",
        "counting sort",
        "stable vs unstable sort",
      ],
      "machine learning": [
        "supervised vs unsupervised",
        "training/test split",
        "overfitting & regularisation",
        "gradient descent",
        "neural networks",
        "cross-validation",
        "precision vs recall",
      ],
      "operating systems": [
        "process vs thread",
        "CPU scheduling (FCFS, SJF, Round Robin)",
        "deadlock (conditions + prevention)",
        "memory management & paging",
        "virtual memory",
        "semaphores & mutexes",
      ],
      dbms: [
        "ER diagram",
        "normalisation (1NF–3NF)",
        "SQL joins",
        "ACID properties",
        "indexing (B-tree)",
        "transactions & concurrency",
      ],
      "computer networks": [
        "OSI model (7 layers)",
        "TCP vs UDP",
        "IP addressing & subnetting",
        "DNS & HTTP/HTTPS",
        "routing algorithms",
        "congestion control",
      ],
    };

    const lowerTopic = topic.toLowerCase();
    const match = Object.entries(keywordMap).find(([key]) =>
      lowerTopic.includes(key)
    );

    if (match) {
      return (
        `📌 Key concepts for "${topic}":\n` +
        match[1].map((k, i) => `  ${i + 1}. ${k}`).join("\n")
      );
    }

    return (
      `📌 General study framework for "${topic}":\n` +
      [
        "1. Definition & motivation (WHY it exists)",
        "2. Core operations / algorithms",
        "3. Time & space complexity",
        "4. Real-world applications",
        "5. Comparison with alternatives",
        "6. Common interview / exam questions",
      ].join("\n")
    );
  },
  {
    name: "get_study_keywords",
    description:
      "Returns the key concepts and subtopics a student should study for a given topic. Use when the student asks what to focus on.",
    schema: z.object({
      topic: z.string().describe("The study topic (e.g., 'graphs', 'sorting', 'machine learning')"),
    }),
  }
);

// ── Tool 4: Pomodoro Study Planner ────────────────────────────────────────────
// Generates a time-blocked study schedule using the Pomodoro technique.

export const studyPlannerTool = tool(
  async ({ subject, availableMinutes }) => {
    const pomodoroLen = 25;
    const shortBreak = 5;
    const longBreak = 15;

    const fullCycles = Math.floor(availableMinutes / (pomodoroLen + shortBreak));
    const remaining = availableMinutes % (pomodoroLen + shortBreak);
    const longBreaks = Math.floor(fullCycles / 4);
    const totalStudy = fullCycles * pomodoroLen + Math.min(remaining, pomodoroLen);

    const schedule: string[] = [];
    let clock = 0;

    for (let i = 1; i <= fullCycles; i++) {
      schedule.push(`  [${clock}m] 🟢 Study session ${i} — ${pomodoroLen} min`);
      clock += pomodoroLen;
      if (i % 4 === 0 && i < fullCycles) {
        schedule.push(`  [${clock}m] ☕ Long break — ${longBreak} min`);
        clock += longBreak;
      } else if (i < fullCycles) {
        schedule.push(`  [${clock}m] ⏸️  Short break — ${shortBreak} min`);
        clock += shortBreak;
      }
    }
    if (remaining >= 10) {
      schedule.push(`  [${clock}m] 🟡 Final session — ${remaining} min (review)`);
    }

    return (
      `📅 Pomodoro Plan for "${subject}" (${availableMinutes} min available)\n` +
      "─".repeat(45) + "\n" +
      schedule.join("\n") + "\n" +
      "─".repeat(45) + "\n" +
      `✅ Total study time: ~${totalStudy} min across ${fullCycles} sessions\n` +
      `💡 Pro tip: Use the last session to review — not learn new content!`
    );
  },
  {
    name: "study_planner",
    description:
      "Creates a Pomodoro-technique study schedule given a subject and total available time. Use when a student wants to plan their study session.",
    schema: z.object({
      subject: z.string().describe("The subject or topic to study"),
      availableMinutes: z
        .number()
        .describe("Total time available in minutes (e.g., 90, 120)"),
    }),
  }
);

// ── Tool 5: Exam Readiness Checker ────────────────────────────────────────────
// Scores how prepared a student is based on what they know vs. what to study.

export const readinessCheckTool = tool(
  async ({ topic, knownConcepts, totalConcepts }) => {
    const pct = Math.round((knownConcepts / totalConcepts) * 100);
    let badge = "";
    let advice = "";

    if (pct >= 80) {
      badge = "🟢 READY";
      advice = "You're well-prepared! Do a quick review pass and rest well.";
    } else if (pct >= 60) {
      badge = "🟡 ALMOST READY";
      advice = "Focus on the gaps. One more solid session should do it.";
    } else if (pct >= 40) {
      badge = "🟠 NEEDS WORK";
      advice = "Prioritise the most-tested concepts. Skip deep dives for now.";
    } else {
      badge = "🔴 NOT READY";
      advice = "Spend at least 2–3 focused Pomodoro sessions before the exam.";
    }

    return (
      `📊 Exam Readiness for "${topic}"\n` +
      `   Status : ${badge}\n` +
      `   Score  : ${knownConcepts}/${totalConcepts} concepts covered (${pct}%)\n` +
      `   Advice : ${advice}`
    );
  },
  {
    name: "exam_readiness_check",
    description:
      "Evaluates exam readiness by comparing known vs. total concepts. Use when a student wants to know if they are prepared enough.",
    schema: z.object({
      topic: z.string().describe("Exam topic or subject"),
      knownConcepts: z
        .number()
        .describe("Number of concepts the student already knows"),
      totalConcepts: z
        .number()
        .describe("Total number of concepts to know for the exam"),
    }),
  }
);

// ── All tools exported as an array for the agent ─────────────────────────────
export const allTools = [
  calculatorTool,
  dateTool,
  keywordsTool,
  studyPlannerTool,
  readinessCheckTool,
];
