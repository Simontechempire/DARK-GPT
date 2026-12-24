import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const API_URL = "https://darkgpt.live/v1/chat/completions";
const DEFAULT_MODEL = process.env.DARKGPT_MODEL || "pixtral-12b";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

app.get("/api/health", (_req, res) => {
  res.json({
    name: "DARK GPT",
    status: "online",
    provider: "darkgpt.live",
    model: DEFAULT_MODEL,
    apiKeyConfigured: Boolean(process.env.DARKGPT_API_KEY)
  });
});

app.post("/api/chat", async (req, res) => {
  const apiKey = process.env.DARKGPT_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "DARKGPT_API_KEY is not configured in the hosting environment." });
  }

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

  const payload = {
    model: DEFAULT_MODEL,
    messages: [
      {
        role: "system",
        content: "You are DARK GPT, created by FACELESS TECH. Reply in the user's language. Be accurate, useful, and clear.\n" +
          (personas[style] || personas.normal)
      },
      ...history
    ],
    temperature: 0.7
  };

  let upstream;
  try {
    upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(90000)
    });
  } catch (error) {
    console.error("DARKGPT provider connection error:", error.message);
    return res.status(502).json({
      error: "Could not connect to darkgpt.live. Please try again."
    });
  }

  const raw = await upstream.text();
  let data;
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    console.error("DARKGPT returned a non-JSON response:", raw.slice(0, 500));
    return res.status(502).json({ error: "The AI provider returned an invalid response." });
  }

  if (!upstream.ok) {
    const providerMessage =
      data?.error?.message ||
      data?.message ||
      data?.error ||
      `Provider request failed with HTTP ${upstream.status}`;
    console.error("DARKGPT provider error:", upstream.status, providerMessage);
    return res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502)
      .json({ error: String(providerMessage) });
  }

  const answer = data?.choices?.[0]?.message?.content;
  const text = typeof answer === "string"
    ? answer
    : Array.isArray(answer)
      ? answer.map((part) => typeof part === "string" ? part : (part?.text || "")).join("")
      : "";

  if (!text.trim()) {
    console.error("DARKGPT response contained no assistant text:", JSON.stringify(data).slice(0, 1000));
    return res.status(502).json({ error: "The AI provider returned no message. Check that the selected model is available to your API key." });
  }

  // The existing browser client reads Server-Sent Events. Send the completed
  // provider response in that format while keeping the provider key server-side.
  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  res.write("data: " + JSON.stringify({ text }) + "\n\n");
  res.write("data: [DONE]\n\n");
  res.end();
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DARK GPT listening on port ${PORT}; provider=darkgpt.live; model=${DEFAULT_MODEL}`);
});
