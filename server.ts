import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { DecisionAnalysis } from "./src/types/decision.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-4-hydrogen";
const FALLBACK_MODEL_NAME = "gemini-3.1-flash-lite";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const proConPointSchema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: "Short unique identifier like p1, c1" },
    text: { type: Type.STRING, description: "Crisp 6-14 word summary of the argument" },
    category: {
      type: Type.STRING,
      description: "Single concise domain category such as Financial, Growth, Risk, Lifestyle, Time",
    },
    impact: {
      type: Type.STRING,
      description: "Must be exactly one of: high, medium, low",
    },
    explanation: {
      type: Type.STRING,
      description: "1-2 concrete sentences explaining why this matters in practice",
    },
  },
  required: ["id", "text", "category", "impact", "explanation"],
};

const swotPointSchema = {
  type: Type.OBJECT,
  properties: {
    point: { type: Type.STRING, description: "Concise factor headline (4-10 words)" },
    detail: { type: Type.STRING, description: "1 sentence of concrete reasoning" },
  },
  required: ["point", "detail"],
};

const swotMitigationPointSchema = {
  type: Type.OBJECT,
  properties: {
    point: { type: Type.STRING, description: "Concise risk/weakness headline (4-10 words)" },
    detail: { type: Type.STRING, description: "1 sentence explaining the exposure" },
    mitigation: { type: Type.STRING, description: "1 actionable sentence on how to reduce or hedge this" },
  },
  required: ["point", "detail", "mitigation"],
};

const decisionAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    decisionTitle: {
      type: Type.STRING,
      description: "Clean, concise editorial title for the decision (4-10 words)",
    },
    decisionType: {
      type: Type.STRING,
      description: "Concise category label such as Career, Finance, Relocation, Product, Lifestyle",
    },
    options: {
      type: Type.ARRAY,
      description: "2 to 4 distinct, realistic options being evaluated",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Short slug id like opt-1, opt-2" },
          name: { type: Type.STRING, description: "Clear, concise option label (2-6 words)" },
          tagline: { type: Type.STRING, description: "1 concise sentence characterizing this choice" },
          bestFor: { type: Type.STRING, description: "Who or what priority this option serves best" },
          pros: {
            type: Type.ARRAY,
            description: "3 to 4 concrete, non-overlapping pros",
            items: proConPointSchema,
          },
          cons: {
            type: Type.ARRAY,
            description: "3 to 4 concrete, honest cons or trade-offs",
            items: proConPointSchema,
          },
          swot: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, description: "2 to 3 key strengths", items: swotPointSchema },
              weaknesses: { type: Type.ARRAY, description: "2 to 3 key weaknesses", items: swotMitigationPointSchema },
              opportunities: { type: Type.ARRAY, description: "2 to 3 key opportunities", items: swotPointSchema },
              threats: { type: Type.ARRAY, description: "2 to 3 key threats", items: swotMitigationPointSchema },
            },
            required: ["strengths", "weaknesses", "opportunities", "threats"],
          },
        },
        required: ["id", "name", "tagline", "bestFor", "pros", "cons", "swot"],
      },
    },
    criteria: {
      type: Type.ARRAY,
      description: "4 to 6 orthogonal comparison criteria for the weighted comparison table",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Short slug id like crit-1" },
          name: { type: Type.STRING, description: "Concise criterion name (2-4 words)" },
          description: { type: Type.STRING, description: "1 sentence clarifying what is measured" },
          defaultWeight: {
            type: Type.INTEGER,
            description: "Importance weight from 1 (low) to 5 (critical)",
          },
          cells: {
            type: Type.ARRAY,
            description: "One entry per option in options, matching optionId",
            items: {
              type: Type.OBJECT,
              properties: {
                optionId: { type: Type.STRING },
                score: {
                  type: Type.INTEGER,
                  description: "Score from 1 (poor) to 10 (exceptional) for this option on this criterion",
                },
                summary: {
                  type: Type.STRING,
                  description: "Crisp 3-7 word summary for the table cell",
                },
                detail: {
                  type: Type.STRING,
                  description: "1-2 sentences justifying the score and trade-off",
                },
              },
              required: ["optionId", "score", "summary", "detail"],
            },
          },
        },
        required: ["id", "name", "description", "defaultWeight", "cells"],
      },
    },
    verdict: {
      type: Type.OBJECT,
      properties: {
        recommendedOptionId: { type: Type.STRING },
        recommendedOptionName: { type: Type.STRING },
        headline: {
          type: Type.STRING,
          description: "Decisive 1-sentence tiebreaker recommendation",
        },
        rationale: {
          type: Type.STRING,
          description: "2-3 sentences synthesizing the decisive trade-offs",
        },
        runnerUpNote: {
          type: Type.STRING,
          description: "1-2 sentences explaining when the runner-up option becomes the better pick",
        },
        tenTenTen: {
          type: Type.OBJECT,
          properties: {
            tenDays: { type: Type.STRING, description: "Expected impact/feeling 10 days after choosing" },
            tenMonths: { type: Type.STRING, description: "Expected impact/trajectory 10 months out" },
            tenYears: { type: Type.STRING, description: "Long-term compounding impact 10 years out" },
          },
          required: ["tenDays", "tenMonths", "tenYears"],
        },
        gutCheckQuestion: {
          type: Type.STRING,
          description: "One sharp tiebreaker reflection question to resolve emotional hesitation",
        },
        blindSpots: {
          type: Type.ARRAY,
          description: "3 concrete verification steps or hidden questions to check before committing",
          items: { type: Type.STRING },
        },
      },
      required: [
        "recommendedOptionId",
        "recommendedOptionName",
        "headline",
        "rationale",
        "runnerUpNote",
        "tenTenTen",
        "gutCheckQuestion",
        "blindSpots",
      ],
    },
  },
  required: ["decisionTitle", "decisionType", "options", "criteria", "verdict"],
};

const SYSTEM_INSTRUCTION = `You are The Tiebreaker, a rigorous, pragmatic decision-science analyst.
Your job is to dissect a user's real-world decision objectively and clearly across three analytical lenses:
1) Pros & Cons per option (sharp, non-redundant arguments with concrete explanations)
2) A Weighted Comparison Table (orthogonal decision criteria with 1-10 scores, crisp table-cell summaries, and rationale)
3) A full SWOT Analysis per option (Internal Strengths & Weaknesses + External Opportunities & Threats, with actionable mitigations)
4) A grounded Tiebreaker Verdict (clear recommendation, runner-up pivot condition, 10-10-10 horizon, a gut-check question, and blind spots to verify).

Rules:
- If the user provides explicit options, evaluate those exact options (2 to 4 options).
- If the user asks a binary or open-ended dilemma without explicit options (e.g., "Should I quit my job to freelance?"), frame 2 to 3 distinct, realistic options (e.g., "Yes — Go full-time now", "No — Stay and renegotiate", and optionally "Phased transition — Build runway first").
- Ensure every criterion in "criteria" has a cell matching every optionId in "options".
- Keep impact levels strictly to "high", "medium", or "low".
- Keep defaultWeight strictly between 1 and 5, and scores strictly between 1 and 10.
- Be balanced, concrete, and avoid generic platitudes. Tailor every point to the user's stated context and constraints.`;

function normalizeAnalysis(
  raw: Omit<DecisionAnalysis, "id" | "createdAt" | "originalPrompt" | "context">,
  originalPrompt: string,
  context: string,
  existingId?: string
): DecisionAnalysis {
  const options = (raw.options || []).map((opt, idx) => ({
    ...opt,
    id: opt.id || `opt-${idx + 1}`,
    pros: (opt.pros || []).map((p, pIdx) => ({
      ...p,
      id: `${opt.id || `opt-${idx + 1}`}-pro-${pIdx + 1}`,
      impact: (["high", "medium", "low"].includes(String(p.impact).toLowerCase())
        ? String(p.impact).toLowerCase()
        : "medium") as "high" | "medium" | "low",
    })),
    cons: (opt.cons || []).map((c, cIdx) => ({
      ...c,
      id: `${opt.id || `opt-${idx + 1}`}-con-${cIdx + 1}`,
      impact: (["high", "medium", "low"].includes(String(c.impact).toLowerCase())
        ? String(c.impact).toLowerCase()
        : "medium") as "high" | "medium" | "low",
    })),
  }));

  const optionIds = new Set(options.map((o) => o.id));
  const criteria = (raw.criteria || []).map((crit, idx) => {
    const cellsById = new Map((crit.cells || []).map((cell) => [cell.optionId, cell]));
    const normalizedCells = options.map((opt) => {
      const matched = cellsById.get(opt.id);
      if (matched) {
        return {
          ...matched,
          score: Math.max(1, Math.min(10, Math.round(Number(matched.score) || 5))),
        };
      }
      return {
        optionId: opt.id,
        score: 5,
        summary: "Moderate fit",
        detail: "No specific score delta provided for this criterion.",
      };
    });

    return {
      ...crit,
      id: crit.id || `crit-${idx + 1}`,
      defaultWeight: Math.max(1, Math.min(5, Math.round(Number(crit.defaultWeight) || 3))),
      cells: normalizedCells,
    };
  });

  const recommendedValid = optionIds.has(raw.verdict?.recommendedOptionId);
  const fallbackOpt = options[0];

  return {
    id: existingId || `dec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    decisionTitle: raw.decisionTitle || originalPrompt.slice(0, 60),
    originalPrompt,
    context,
    decisionType: raw.decisionType || "Decision",
    options,
    criteria,
    verdict: {
      ...raw.verdict,
      recommendedOptionId: recommendedValid ? raw.verdict.recommendedOptionId : fallbackOpt?.id || "opt-1",
      recommendedOptionName: recommendedValid
        ? raw.verdict.recommendedOptionName
        : fallbackOpt?.name || "Primary Option",
    },
  };
}

function isTransientHighDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("500") ||
    msg.includes("INTERNAL")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: string,
  config: Record<string, unknown>
) {
  const delaysMs = [700, 1600];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      return await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config,
      });
    } catch (err) {
      lastError = err;
      if (!isTransientHighDemandError(err)) {
        throw err;
      }
      if (attempt < delaysMs.length) {
        const jitter = Math.floor(Math.random() * 250);
        await sleep(delaysMs[attempt] + jitter);
      }
    }
  }

  // Final fallback to flash-lite if primary model remains saturated with 503
  try {
    const fallbackConfig = { ...config };
    delete fallbackConfig.thinkingConfig;
    return await ai.models.generateContent({
      model: FALLBACK_MODEL_NAME,
      contents,
      config: fallbackConfig,
    });
  } catch {
    throw lastError;
  }
}

function extractReadableMessage(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed?.error?.message && typeof parsed.error.message === "string") {
      return parsed.error.message;
    }
    if (typeof parsed?.message === "string") {
      return parsed.message;
    }
  } catch {
    // Not raw JSON
  }
  return rawMessage;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const readable = extractReadableMessage(rawMessage);

  if (rawMessage.includes("GEMINI_API_KEY is not configured")) {
    return {
      status: 500,
      message: "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (
    rawMessage.includes("403") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message: "Your Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.",
    };
  }
  if (rawMessage.includes("503") || rawMessage.includes("UNAVAILABLE") || rawMessage.includes("high demand")) {
    return {
      status: 503,
      message: "The AI service is experiencing a temporary spike in demand right now. Please wait a few seconds and click Analyze again.",
    };
  }
  if (rawMessage.includes("429") || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Rate limit reached for Gemini API. Please wait a moment and try again.",
    };
  }
  if (rawMessage.includes("404") || rawMessage.includes("NOT_FOUND")) {
    return {
      status: 502,
      message: "The configured Gemini model could not be reached. Please try again shortly.",
    };
  }
  return {
    status: 500,
    message: readable || "Failed to generate decision analysis.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    try {
      const { decision, options, context } = req.body as {
        decision?: string;
        options?: string[];
        context?: string;
      };

      const trimmedDecision = (decision || "").trim();
      if (!trimmedDecision) {
        res.status(400).json({ error: "Please enter a decision you want to evaluate." });
        return;
      }

      const cleanOptions = Array.isArray(options)
        ? options.map((o) => String(o).trim()).filter(Boolean).slice(0, 4)
        : [];
      const cleanContext = (context || "").trim();

      const promptParts = [
        `Decision to analyze: ${trimmedDecision}`,
        cleanOptions.length > 0
          ? `Explicit options provided by user: ${cleanOptions.map((o, i) => `${i + 1}. ${o}`).join("; ")}`
          : `No explicit options list was provided — infer 2 to 3 distinct, realistic choices from the dilemma.`,
        cleanContext
          ? `User constraints, priorities, or context: ${cleanContext}`
          : `No extra constraints specified; infer practical real-world criteria.`,
      ];

      const ai = getAiClient();
      const response = await generateWithRetry(ai, promptParts.join("\n\n"), {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: decisionAnalysisSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      });

      const rawText = (response.text || "").trim();
      if (!rawText) {
        throw new Error("Received an empty response from the model.");
      }

      const parsed = JSON.parse(rawText);
      const analysis = normalizeAnalysis(parsed, trimmedDecision, cleanContext);
      res.json({ analysis });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/refine", async (req: Request, res: Response) => {
    try {
      const { analysis, instruction } = req.body as {
        analysis?: DecisionAnalysis;
        instruction?: string;
      };

      const trimmedInstruction = (instruction || "").trim();
      if (!analysis || !trimmedInstruction) {
        res.status(400).json({ error: "Both the existing analysis and a refinement instruction are required." });
        return;
      }

      const ai = getAiClient();
      const prompt = `Here is the current structured decision analysis JSON:
${JSON.stringify({
  decisionTitle: analysis.decisionTitle,
  originalPrompt: analysis.originalPrompt,
  context: analysis.context,
  decisionType: analysis.decisionType,
  options: analysis.options,
  criteria: analysis.criteria,
  verdict: analysis.verdict,
})}

The user wants to refine or stress-test this decision with the following update:
"${trimmedInstruction}"

Return an updated complete decision analysis JSON incorporating this change cleanly across options, pros/cons, comparison criteria scores, SWOT, and verdict.`;

      const response = await generateWithRetry(ai, prompt, {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: decisionAnalysisSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      });

      const rawText = (response.text || "").trim();
      if (!rawText) {
        throw new Error("Received an empty response from the model.");
      }

      const parsed = JSON.parse(rawText);
      const updatedContext = analysis.context
        ? `${analysis.context} | Update: ${trimmedInstruction}`
        : trimmedInstruction;
      const updated = normalizeAnalysis(parsed, analysis.originalPrompt, updatedContext, analysis.id);
      res.json({ analysis: updated });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/follow-up", async (req: Request, res: Response) => {
    try {
      const { analysis, question } = req.body as {
        analysis?: DecisionAnalysis;
        question?: string;
      };

      const trimmedQuestion = (question || "").trim();
      if (!analysis || !trimmedQuestion) {
        res.status(400).json({ error: "A decision context and question are required." });
        return;
      }

      const ai = getAiClient();
      const response = await generateWithRetry(
        ai,
        `Context of decision "${analysis.decisionTitle}":
Options: ${analysis.options.map((o) => `${o.name} (${o.tagline})`).join(" vs. ")}
Current Recommendation: ${analysis.verdict.recommendedOptionName} — ${analysis.verdict.headline}
User constraints: ${analysis.context || "None specified"}

User's specific follow-up question: "${trimmedQuestion}"`,
        {
          systemInstruction:
            "You are The Tiebreaker, a direct and pragmatic decision advisor. Answer the user's follow-up question concisely with concrete, actionable reasoning grounded in their decision options. Keep your answer under 160 words and provide a crisp 1-sentence key takeaway.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING, description: "Direct, practical answer in 2-4 clear sentences" },
              keyTakeaway: { type: Type.STRING, description: "1 crisp actionable takeaway sentence" },
            },
            required: ["answer", "keyTakeaway"],
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        }
      );

      const rawText = (response.text || "").trim();
      if (!rawText) {
        throw new Error("Received an empty response from the model.");
      }
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Ensure unmatched /api/* routes always return JSON instead of SPA HTML
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API route not found." });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*splat}", (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Tiebreaker server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
