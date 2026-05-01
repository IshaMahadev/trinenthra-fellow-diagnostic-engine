# Trinethra — Supervisor Feedback Analyzer

**DeepThought · Trinethra Module**

An AI-assisted tool that analyzes supervisor call transcripts and maps them to DeepThought's 1-10 Fellow performance rubric. Built for psychology interns to get a structured draft assessment in under 2 minutes instead of 45.

---

## What It Does

Paste a supervisor transcript → click **Run Analysis** → get:

1. **Performance Score (1–10)** with rubric label, band, and confidence
2. **Evidence Extraction** — specific quotes tagged by signal (positive/negative) and dimension
3. **KPI Mapping** — links the Fellow's work to Lead Gen, TAT, Quality, NPS, etc.
4. **Gap Analysis** — which dimensions (execution, systems building, KPI impact, change management) the transcript didn't cover
5. **Follow-Up Questions** — 3–5 targeted questions for the next supervisor call

---

## Architecture

```
Browser (React/Vite, port 5173)
    ↓ POST /analyze
Express Backend (Node.js, port 3001)
    ↓ POST http://localhost:11434/api/generate
Ollama (local LLM runtime)
    → llama3.2 model
```

The frontend proxies `/analyze` and `/health` to the backend via Vite's dev server. The backend builds a structured system prompt embedding the full rubric, KPI definitions, bias detection logic, and the 6 vs 7 critical boundary, then sends the transcript to Ollama.

---

## Setup Instructions

### Prerequisites

- Node.js 18+ installed
- ~4 GB free disk space (for the model)
- 8 GB RAM recommended

### Step 1: Install Ollama

**No API key needed. Ollama runs 100% locally and is free.**

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows
# Download installer from https://ollama.com/download
```

### Step 2: Pull the model

```bash
ollama pull llama3.2
```

This downloads the 3B parameter model (~2 GB). One-time download.

> **Slow machine?** Use `ollama pull phi3` or `ollama pull tinyllama` instead — they're smaller. Update `MODEL=phi3` in the backend env if you do.

### Step 3: Start Ollama

```bash
ollama serve
```

Keep this terminal open. Ollama runs at `http://localhost:11434`.

### Step 4: Install & start the backend

```bash
cd backend
npm install
npm start
```

Backend runs at `http://localhost:3001`.

### Step 5: Install & start the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

### Step 6: Open the app

Go to **http://localhost:5173** in your browser.

The green "Ollama connected" badge in the top-right confirms everything is working.

---

## Quick Start (all in one)

```bash
# Terminal 1
ollama serve

# Terminal 2
cd backend && npm install && npm start

# Terminal 3
cd frontend && npm install && npm run dev
```

---

## Testing with Sample Transcripts

The app ships with 3 pre-loaded sample transcripts (click the numbered buttons in the left panel):

| Sample | Fellow | Expected Score | The Trap |
|--------|--------|---------------|----------|
| 1 | Karthik — Veerabhadra Auto | 6–7 | Warm supervisor, mostly Layer 1 work. A lazy LLM gives 8. |
| 2 | Meena — Lakshmi Textiles | 7–8 | Critical supervisor, but evidence shows real systems building. A lazy LLM gives 4. |
| 3 | Anil — Prabhat Foods | 5–6 | Glowing supervisor, but Anil is absorbing workload, not building systems. A lazy LLM gives 9. |

If the scores land within ±1 of the expected ranges, the prompt engineering is working.

---

## Model Used

**llama3.2** (Meta, 3B parameters)

Chosen because:
- Runs on most laptops (8 GB RAM)
- Good instruction following for structured JSON output
- Fast enough for a 10-minute workflow target
- Free and local — no API key, no cost, no data leaving the machine

Temperature is set to `0.1` to keep output consistent and reduce hallucination in scoring.

---

## Design Challenges Tackled

### Challenge 1: Structured Output Reliability

LLMs don't always return clean JSON. The backend uses a 3-layer parsing strategy:

1. Direct `JSON.parse()` on the raw response
2. Regex extraction of the first `{...}` block if step 1 fails
3. Strip markdown fences (` ```json `) and retry

Temperature `0.1` significantly reduces format deviation. If all three fail, the user gets a clear error with the raw output snippet for debugging.

### Challenge 2: The 6 vs 7 Boundary

This is the hardest scoring problem. A reliable task executor (6) and a problem identifier (7) can look identical if you only read surface-level praise. The system prompt dedicates a full section to this boundary with explicit examples:

> "Score 6: He does everything I give him. Very reliable." → executes tasks DEFINED BY OTHERS
> "Score 7: She noticed our rejection rate goes up on Mondays and started tracking why." → IDENTIFIES PROBLEMS the supervisor hadn't articulated

The prompt also instructs the model to detect the **Survivability Test**: "If the Fellow left tomorrow, would any system they built keep running?"

### Challenge 3: Bias Detection

The prompt names and explains 5 supervisor biases (Helpfulness Bias, Presence Bias, Halo Effect, Recency Bias, Dependency Trap) and instructs the model to call them out explicitly in the `biasesDetected` field. The UI surfaces this as a prominent warning block on the score card.

### Challenge 4: Showing Uncertainty

The UI is explicitly designed to prevent automation bias:
- Analysis is labeled "AI-generated draft" with a dashed notice at the bottom
- Each evidence card is expandable so the intern can check the LLM's interpretation against the original quote
- Confidence field ("high" / "medium" / "low") is surfaced on the score badge
- The 4-dimension coverage grid shows at a glance what the transcript DID NOT cover

---

## What I'd Improve With More Time

1. **Side-by-side view** — Transcript on the left, analysis on the right, with highlighted quotes that link to evidence cards when you hover over them.

2. **Human review layer** — Let the intern accept/reject/edit individual evidence items before finalizing the assessment. Track which AI suggestions were overridden.

3. **Multi-call history** — Store past analyses so the team can track a Fellow's score over time (3-month check-in vs 5-month check-in).

4. **Streaming responses** — Show the JSON as it's generated instead of waiting for the full response. Reduces perceived latency significantly.

5. **Prompt versioning** — Log which prompt version produced each analysis so the team can A/B test prompt changes against historical transcripts.

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend port |
| `OLLAMA_URL` | `http://localhost:11434` | Ollama API URL |
| `MODEL` | `llama3.2` | Ollama model to use |

---

## Project Structure

```
trinethra/
├── backend/
│   ├── index.js          # Express server + prompt builder + Ollama integration
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Root component, state management
│   │   ├── App.css
│   │   ├── index.css         # Global design tokens
│   │   ├── main.jsx
│   │   └── components/
│   │       ├── TranscriptInput.jsx   # Left panel: input form + samples
│   │       ├── TranscriptInput.css
│   │       ├── AnalysisPanel.jsx     # Right panel: tabbed results display
│   │       └── AnalysisPanel.css
│   ├── index.html
│   ├── vite.config.js        # Vite + proxy config
│   └── package.json
└── README.md
```
