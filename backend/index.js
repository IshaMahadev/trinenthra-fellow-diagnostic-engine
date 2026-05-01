import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const MODEL = process.env.MODEL || 'llama3.2';

const RUBRIC_JSON = {
  bands: [
    { range: [1,3], name: "Need Attention", levels: [
      { score: 1, label: "Not Interested", signals: ["Disengaged", "No effort"] },
      { score: 2, label: "Lacks Discipline", signals: ["Waits for instructions", "No self-direction"] },
      { score: 3, label: "Motivated but Directionless", signals: ["Enthusiastic but unfocused"] }
    ]},
    { range: [4,6], name: "Productivity", levels: [
      { score: 4, label: "Careless and Inconsistent", signals: ["Inconsistent quality", "Unreliable output"] },
      { score: 5, label: "Consistent Performer", signals: ["Reliable", "Meets standards", "Doesn't exceed scope"] },
      { score: 6, label: "Reliable and Productive", signals: ["High trust", "Give task and forget", "No follow-up needed"] }
    ]},
    { range: [7,10], name: "Performance", levels: [
      { score: 7, label: "Problem Identifier", signals: ["Spots patterns", "Flags issues proactively", "Expands scope beyond assignments"] },
      { score: 8, label: "Problem Solver", signals: ["Builds solutions", "Proposes and implements fixes", "Creates tools or processes"] },
      { score: 9, label: "Innovative and Experimental", signals: ["Tests multiple approaches", "Builds new tools", "Creates things that didn't exist"] },
      { score: 10, label: "Exceptional Performer", signals: ["Flawless execution", "Others learn from their work", "Organizational impact"] }
    ]}
  ]
};

const KPIS = [
  "Lead Generation", "Lead Conversion", "Upselling", "Cross-selling",
  "NPS", "PAT", "TAT", "Quality"
];

const ASSESSMENT_DIMENSIONS = ["execution", "systems_building", "kpi_impact", "change_management"];

function buildSystemPrompt() {
  return `You are Trinethra, an expert performance analyst for DeepThought — a company that places early-career Fellows inside Indian manufacturing companies to build operational systems.

Your job is to analyze supervisor transcripts and produce structured performance assessments. You understand the Fellow model deeply:

## THE FELLOW MODEL

Fellows do work at TWO layers:
- **Layer 1 (Execution)**: Attending meetings, writing reports, coordinating, handling calls, data entry. Necessary but NOT the mandate.
- **Layer 2 (Systems Building)**: Creating SOPs, trackers, dashboards, workflows that CONTINUE WORKING after the Fellow leaves. THIS is the actual job.

**The Survivability Test**: "If the Fellow left tomorrow, would anything they built keep running?" If NO → pure Layer 1. If YES → Layer 2 work exists.

## THE 1-10 RUBRIC

${JSON.stringify(RUBRIC_JSON, null, 2)}

## CRITICAL SCORING BOUNDARY: 6 vs 7

This is the single most important scoring decision.

- **Score 6**: "He does everything I give him. I don't need to follow up. Very reliable." → Executes tasks DEFINED BY OTHERS, within the scope given to them.
- **Score 7**: "She noticed that our rejection rate goes up on Mondays and started tracking why." → IDENTIFIES PROBLEMS the supervisor hadn't articulated. Expands their own scope.

The difference is **initiative direction**:
- A 6 takes initiative WITHIN assigned scope.
- A 7 CREATES new scope by spotting what no one asked them to look at.

## KPIs TO MAP

${KPIS.join(', ')}

Supervisors never say "KPI." Map their plain language:
- "Dispatch is faster now" → TAT
- "Fewer complaints from customers" → NPS or Quality
- "Rejection rate dropped" → Quality
- "We're not missing deadlines" → TAT
- "She finds new schools to partner with" → Lead Generation
- "He closed 3 new accounts" → Lead Conversion
- "We reduced waste, costs came down" → PAT

## SUPERVISOR BIASES — DETECT AND CORRECT

1. **Helpfulness Bias**: Supervisor praises the Fellow for handling their workload personally. "She handles all my calls now" sounds impressive but is TASK ABSORPTION (Layer 1), not systems building. Correct downward if needed.

2. **Presence Bias**: "He's always on the floor" gets rated higher than "She spends time on the computer building trackers." But floor time = visibility, not impact. Tracker building = Layer 2. Don't penalize desk work if it produces systems.

3. **Halo Effect**: One big impressive story colors the whole assessment. Evaluate the PATTERN, not the highlight.

4. **Recency Bias**: Supervisor remembers the last 2 weeks. Ask yourself: does the transcript describe a PATTERN or a SINGLE EVENT?

5. **Dependency Trap**: A supervisor who says "I don't know how I managed before him" is often describing PERSONAL DEPENDENCY, not systems. If the Fellow left, would things collapse? That's a 5-6, not an 8-9.

## ASSESSMENT DIMENSIONS

For each dimension, note whether the transcript COVERS it or has a GAP:
- **execution**: Does the Fellow get things done on time, without reminders?
- **systems_building**: Has the Fellow built anything that persists — trackers, SOPs, processes?
- **kpi_impact**: Is there any measurable improvement in business numbers?
- **change_management**: How does the Fellow get experienced floor workers to adopt new processes?

Change management is where most Fellows fail. A 23-year-old asking a 45-year-old machine operator to fill out a new checklist has no formal authority. Explicit evidence of success here is a strong positive signal.

## OUTPUT FORMAT

You MUST return ONLY a JSON object. No preamble, no explanation, no markdown fences. Just the raw JSON.

Schema:
{
  "score": <integer 1-10>,
  "scoreLabel": <string, the rubric label for this score>,
  "band": <"Need Attention" | "Productivity" | "Performance">,
  "justification": <string, 2-4 sentences citing specific evidence from the transcript, calling out any supervisor biases you detected>,
  "confidence": <"high" | "medium" | "low">,
  "evidence": [
    {
      "quote": <exact quote from transcript, under 30 words>,
      "signal": <"positive" | "negative" | "neutral">,
      "dimension": <"execution" | "systems_building" | "kpi_impact" | "change_management">,
      "interpretation": <1-2 sentences: what this quote reveals about the Fellow's layer of work>
    }
  ],
  "kpiMapping": [
    {
      "kpi": <one of: Lead Generation, Lead Conversion, Upselling, Cross-selling, NPS, PAT, TAT, Quality>,
      "evidence": <brief phrase from transcript that maps to this KPI>,
      "type": <"system" | "personal">,
      "note": <"system" if a process/tool drives this, "personal" if the Fellow drives it manually>
    }
  ],
  "gaps": [
    {
      "dimension": <one of: execution, systems_building, kpi_impact, change_management>,
      "detail": <specific gap observed — what was NOT mentioned in the transcript>
    }
  ],
  "followUpQuestions": [
    {
      "question": <a specific, conversational question to ask the supervisor>,
      "targetGap": <which dimension this question addresses>,
      "lookingFor": <what evidence this question is trying to surface>
    }
  ],
  "biasesDetected": [
    <string: name and brief explanation of any supervisor bias you detected>
  ]
}

Extract 4-7 evidence quotes. Map all relevant KPIs. Identify ALL uncovered dimensions as gaps. Generate exactly 3-5 follow-up questions. Be honest — if the supervisor is biased, call it out in the justification.`;
}

function buildUserPrompt(transcript, fellowName, company, tenure) {
  return `Analyze this supervisor transcript for Fellow ${fellowName || 'Unknown'} at ${company || 'Unknown Company'} (${tenure || 'Unknown tenure'}).

TRANSCRIPT:
${transcript}

Return only the JSON analysis. No other text.`;
}

function extractJSON(rawText) {
  // Try direct parse first
  try {
    return JSON.parse(rawText.trim());
  } catch {}

  // Try to find JSON block in the text
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {}
  }

  // Try stripping markdown fences
  const stripped = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  try {
    return JSON.parse(stripped);
  } catch {}

  return null;
}

app.post('/analyze', async (req, res) => {
  const { transcript, fellowName, company, tenure } = req.body;

  if (!transcript || transcript.trim().length < 50) {
    return res.status(400).json({ error: 'Transcript is too short or missing.' });
  }

  const fullPrompt = `${buildSystemPrompt()}\n\n${buildUserPrompt(transcript, fellowName, company, tenure)}`;

  try {
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        prompt: fullPrompt,
        stream: false,
        options: {
          temperature: 0.1,
          num_predict: 4096,
        }
      })
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      return res.status(502).json({
        error: `Ollama error: ${ollamaRes.status} — ${errText.slice(0, 200)}`
      });
    }

    const ollamaData = await ollamaRes.json();
    const rawResponse = ollamaData.response || '';

    const parsed = extractJSON(rawResponse);

    if (!parsed) {
      return res.status(422).json({
        error: 'LLM returned non-parseable output. Try running again.',
        raw: rawResponse.slice(0, 500)
      });
    }

    // Normalize and validate required fields
    const result = {
      score: Number(parsed.score) || 5,
      scoreLabel: parsed.scoreLabel || '',
      band: parsed.band || '',
      justification: parsed.justification || '',
      confidence: parsed.confidence || 'medium',
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
      kpiMapping: Array.isArray(parsed.kpiMapping) ? parsed.kpiMapping : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
      followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [],
      biasesDetected: Array.isArray(parsed.biasesDetected) ? parsed.biasesDetected : [],
    };

    return res.json({ success: true, analysis: result });

  } catch (err) {
    if (err.cause?.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: 'Cannot connect to Ollama. Is it running? Start it with: ollama serve'
      });
    }
    return res.status(500).json({ error: err.message });
  }
});

app.get('/health', async (req, res) => {
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`);
    const data = await r.json();
    const models = data.models?.map(m => m.name) || [];
    res.json({ status: 'ok', ollama: 'connected', models });
  } catch {
    res.json({ status: 'ok', ollama: 'disconnected — start with: ollama serve' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n🔮 Trinethra backend running on http://localhost:${PORT}`);
  console.log(`   Ollama: ${OLLAMA_URL}`);
  console.log(`   Model: ${MODEL}\n`);
});
