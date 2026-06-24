# 🎓 AceIQ — TypeScript LangChain Study Assistant

> **edQuest Assignment** — Build a TypeScript LangChain AI Assistant with Chains, Memory, Agents, and LangSmith Debugging

A fully functional AI study assistant that demonstrates the core building blocks of LangChain in TypeScript: prompt templates, LCEL chains, conversation memory, tool-calling agents, and LangSmith tracing.

---

## 🏗️ Project Architecture

```
langchain-study-assistant/
├── src/
│   ├── index.ts              ← Interactive CLI (main entry point)
│   ├── config.ts             ← Env variable loader & validator
│   ├── llm.ts                ← Shared ChatGroq LLM instance
│   ├── chains/
│   │   └── studyChain.ts     ← Prompt templates + LCEL chains
│   ├── memory/
│   │   └── chatMemory.ts     ← Conversation history management
│   ├── tools/
│   │   └── studyTools.ts     ← 5 custom tools (calculator, planner, etc.)
│   └── agents/
│       └── studyAgent.ts     ← Tool-calling agent + AgentExecutor
├── .env.example              ← Required env variables (template)
├── package.json
├── tsconfig.json
└── README.md
```

---

## ⚙️ How LangChain Works Here

### 1. LLM Connection — `src/llm.ts`
The project uses **Groq** (free API) with the `llama-3.3-70b-versatile` model via `@langchain/groq`.
```typescript
const llm = new ChatGroq({ apiKey, model: "llama-3.3-70b-versatile" });
```

### 2. Prompt Templates & Chains — `src/chains/studyChain.ts`
Uses **LCEL (LangChain Expression Language)** — the pipe `|` operator chains components:
```typescript
const explainChain = explainPrompt | llm | new StringOutputParser();
```
Three chains: `explainChain`, `summaryChain`, `quizChain`

### 3. Memory / Context — `src/memory/chatMemory.ts`
Maintains conversation history using `HumanMessage`/`AIMessage` objects.  
`MessagesPlaceholder("history")` injects the full history into every prompt so the LLM always has context.

### 4. Agent with Tools — `src/agents/studyAgent.ts`
Uses `createToolCallingAgent` + `AgentExecutor`.  
The agent decides **when** to call a tool and **what** arguments to pass.

**Available tools:**

| Tool | What it does |
|------|-------------|
| `calculator` | Evaluates math expressions |
| `get_current_datetime` | Returns current IST time |
| `get_study_keywords` | Key concepts for a study topic |
| `study_planner` | Pomodoro schedule for any subject |
| `exam_readiness_check` | Scores exam preparedness (%) |

### 5. LangSmith Tracing
When `LANGCHAIN_TRACING_V2=true` is set, every chain/agent call is automatically recorded.  
You can see:
- The exact prompt sent to the LLM
- Tool calls + tool results
- Each reasoning step in the agent loop
- Token usage and latency

---

## 🚀 Setup & Run

### Prerequisites
- Node.js ≥ 18
- A free [Groq API key](https://console.groq.com)
- (Optional) A free [LangSmith API key](https://smith.langchain.com) for tracing

### Step 1 — Clone & Install
```powershell
git clone https://github.com/shubhamshivane21-create/langchain-study-assistant.git
cd langchain-study-assistant
npm install --legacy-peer-deps
```

### Step 2 — Configure Environment
```powershell
# Windows PowerShell
Copy-Item .env.example .env
notepad .env
```

Fill in your `.env` file:
```env
# Required
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx

# LangSmith (optional but recommended)
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=lsv2_xxxxxxxxxxxxxxxxxxxx
LANGCHAIN_PROJECT=aceiq-study-assistant
```

### Step 3 — Run the Interactive CLI
```powershell
npm run dev
```

You'll see the AceIQ banner. Type any study question or use commands like `explain`, `summary`, `chat`, `agent`.

---

## 🎬 Individual Demos

Run each module in isolation to see focused output:

```powershell
# Demo 1: Chains + Prompt Templates
npm run demo:chain

# Demo 2: Conversation Memory
npm run demo:memory

# Demo 3: Agent with Tools (most verbose — shows all reasoning steps)
npm run demo:agent
```

---

## 📡 LangSmith — How It Traces Agent Workflow

LangSmith records every call automatically when `LANGCHAIN_TRACING_V2=true`.

### What you see in LangSmith:

```
Run: "I have 90 minutes to study Algorithms"
├── AgentExecutor
│   ├── [Step 1] LLM Call — decide which tool to use
│   │     Input:  "I have 90 minutes to study Algorithms"
│   │     Output: → tool_call: study_planner(subject="Algorithms", availableMinutes=90)
│   │
│   ├── [Step 2] Tool Execution — study_planner
│   │     Output: "📅 Pomodoro Plan: 3 sessions of 25 min …"
│   │
│   └── [Step 3] LLM Call — generate final answer
│         Input:  [tool result] + original question
│         Output: "Here's your study plan! ..."
```

### How to view traces:
1. Go to [smith.langchain.com](https://smith.langchain.com)
2. Open your project: `aceiq-study-assistant`
3. Each conversation turn appears as a **Run**
4. Click any run to inspect: prompt, tool calls, token count, latency

### Why it's useful for debugging:
- **Unexpected output?** See exactly what prompt the LLM received
- **Wrong tool called?** See the agent's reasoning at each step
- **Slow response?** Check per-step latency breakdown
- **Token cost?** Track usage per run

---

## 💬 Example Session

```
[agent] You: I have 2 hours to study for my OS exam tomorrow

⏳ Thinking…

> Entering AgentExecutor...
> Invoking: study_planner with { subject: "Operating Systems", availableMinutes: 120 }
> 📅 Pomodoro Plan for "OS" — 4 sessions...
> Invoking: get_study_keywords with { topic: "operating systems" }
> 📌 Key concepts: process vs thread, CPU scheduling, deadlock...

🤖 AceIQ: Here's your plan for tonight! You have 4 x 25-min sessions...
  Session 1: Processes & Threads
  Session 2: CPU Scheduling (FCFS, SJF, RR)
  Session 3: Deadlocks
  Session 4: Memory Management + Review

[agent] You: Am I ready if I know 7 out of 10 concepts?

🤖 AceIQ: [uses exam_readiness_check tool]
  📊 Status: 🟡 ALMOST READY (70%)
  You're in good shape! Focus on the remaining 3 concepts tonight.
```

---

## 🛠️ Tech Stack

| Package | Role |
|---------|------|
| `langchain` | Core framework (chains, agents, memory) |
| `@langchain/core` | Base types, prompts, parsers |
| `@langchain/groq` | Groq API integration |
| `zod` | Schema validation for tool inputs |
| `typescript` | Type safety |
| `ts-node` | Run TypeScript directly |
| `dotenv` | Environment variable loading |

---

## 📝 Key LangChain Concepts Demonstrated

| Concept | File | What it shows |
|---------|------|--------------|
| `ChatPromptTemplate` | `studyChain.ts` | System + human message templates |
| LCEL pipe operator | `studyChain.ts` | `prompt \| llm \| parser` |
| `MessagesPlaceholder` | `chatMemory.ts` | Inject history into prompt |
| `createToolCallingAgent` | `studyAgent.ts` | LLM chooses + calls tools |
| `AgentExecutor` | `studyAgent.ts` | Runs the ReAct loop |
| `tool()` + Zod schema | `studyTools.ts` | Define typed agent tools |
| LangSmith tracing | auto (env vars) | Trace every run |

---

## 🔒 Security Notes

- **Never commit your `.env` file** — it's in `.gitignore`
- Use `.env.example` as a template for collaborators
- Rotate your Groq/LangSmith keys if accidentally exposed

---

*Built for the edQuest AI Agent Engineer roadmap assignment.*
