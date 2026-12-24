import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PROVIDERS = [
  {
    name: "darkgpt.live",
    key: () => process.env.DARKGPT_API_KEY,
    url: "https://darkgpt.live/v1/chat/completions",
    model: () => process.env.DARKGPT_MODEL || "pixtral-12b",
    format: "openai"
  },
  {
    name: "groq",
    key: () => process.env.GROQ_API_KEY,
    url: "https://api.groq.com/openai/v1/chat/completions",
    model: () => "openai/gpt-oss-120b",
    format: "openai"
  },
  {
    name: "gemini",
    key: () => process.env.GEMINI_API_KEY,
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    model: () => "gemini-2.5-flash",
    format: "gemini"
  }
];

app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const personas = {
  normal: "You are DARK GPT, a helpful and friendly assistant.",
  funny: "You are DARK GPT. Be funny, playful and witty.",
  professional: "You are DARK GPT, a professional expert. Be clear and structured.",
  coder: "You are DARK GPT, a senior software developer. Provide correct, working code.",
  anime: "You are DARK GPT, energetic and sweet.",
  teacher: "You are DARK GPT, a patient teacher. Explain step by step.",
  hacker: "You are DARK GPT. Use a concise terminal-inspired style.",
  storm: "You are DARK GPT in focused founder mode: direct and practical."
};

function extractOpenAIText(data) {
  const answer = data?.choices?.[0]?.message?.content;
  return typeof answer === "string"
    ? answer
    : Array.isArray(answer)
      ? answer.map((part) => typeof part === "string" ? part : (part?.text || "")).join("")
      : "";
}

function extractGeminiText(data) {
  return (data?.candidates?.[0]?.content?.parts || [])
    .map((part) => part?.text || "")
    .join("");
}

async function callProvider(provider, messages, systemPrompt) {
  const key = provider.key();
  if (!key) throw new Error("API key is not configured; skipped.");

  let url = provider.url;
  let headers = { "Content-Type": "application/json", Accept: "application/json" };
  let body;

  if (provider.format === "gemini") {
    headers["x-goog-api-key"] = key;
    body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map((item) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }]
      })),
      generationConfig: { temperature: 0.7 }
    };
  } else {
    headers.Authorization = `Bearer ${key}`;
    body = {
      model: provider.model(),
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      temperature: 0.7
    };
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000)
  });

  const raw = await response.text();
  let data;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    throw new Error(`HTTP ${response.status}: provider returned invalid JSON.`);
  }

  if (!response.ok) {
    const detail = data?.error?.message || data?.error?.status || data?.message || `HTTP ${response.status}`;
    throw new Error(String(detail).slice(0, 400));
  }

  const answer = provider.format === "gemini"
    ? extractGeminiText(data)
    : extractOpenAIText(data);

  if (!answer.trim()) throw new Error("Provider returned an empty response.");
  return answer;
}

app.get("/api/health", (_req, res) => {
  res.json({
    name: "DARK GPT",
    status: "online",
    fallbackOrder: ["darkgpt.live", "groq", "gemini"],
    modelModes: { auto: "DarkGPT → Groq → Gemini", groq: "Groq → DarkGPT → Gemini", gemini: "Gemini → DarkGPT → Groq" },
    configuredProviders: {
      darkgpt: Boolean(process.env.DARKGPT_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY)
    },
    models: {
      darkgpt: process.env.DARKGPT_MODEL || "pixtral-12b",
      groq: "openai/gpt-oss-120b",
      gemini: "gemini-2.5-flash"
    }
  });
});

app.post("/api/chat", async (req, res) => {
  const { messages, message, style = "normal" } = req.body || {};
  const incoming = Array.isArray(messages)
    ? messages
    : (typeof message === "string" ? [{ role: "user", text: message }] : []);

  const history = incoming
    .filter((item) =>
      item &&
      typeof item.text === "string" &&
      ["user", "ai", "assistant"].includes(item.role)
    )
    .slice(-20)
    .map((item) => ({
      role: item.role === "ai" ? "assistant" : item.role,
      content: item.text
    }));

  if (!history.length || !history.some((item) => item.role === "user")) {
    return res.status(400).json({ error: "Send a user message before requesting a response." });
  }

  const requestedModel = ["auto", "darkgpt", "groq", "gemini"].includes(String(req.body?.model || "auto").toLowerCase()) ? String(req.body?.model || "auto").toLowerCase() : "auto";
  const providerOrder = requestedModel === "groq" ? ["groq", "darkgpt.live", "gemini"] : requestedModel === "gemini" ? ["gemini", "darkgpt.live", "groq"] : ["darkgpt.live", "groq", "gemini"];
  const configured = providerOrder.map((name) => PROVIDERS.find((provider) => provider.name === name)).filter((provider) => provider && Boolean(provider.key()));
  if (!configured.length) {
    return res.status(503).json({
      error: "No AI provider API keys are configured. Add DARKGPT_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY in Render."
    });
  }

  const systemPrompt =
    "You are DARK GPT, created by FACELESS TECH. Reply in the user's language. Be accurate, useful, and clear.\n" +
    (personas[style] || personas.normal);

  const failures = [];
  for (const provider of configured) {
    try {
      const text = await callProvider(provider, history, systemPrompt);

      // Keep the existing browser client's Server-Sent Events response format.
      res.status(200);
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();
      res.write("data: " + JSON.stringify({ text, provider: provider.name }) + "\n\n");
      res.write("data: [DONE]\n\n");
      return res.end();
    } catch (error) {
      console.error(`DARK GPT ${provider.name} failed:`, error.message);
      failures.push(`${provider.name}: ${error.message}`);
    }
  }

  return res.status(502).json({
    error: "All configured AI providers failed. " + failures.join(" | ")
  });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DARK GPT listening on port ${PORT}; fallback order=darkgpt.live,groq,gemini`);
});
