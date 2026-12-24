import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { CHAT_RULES } from "./rules/darkNova.js";
import { CODING_RULES } from "./rules/coding.js";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(__dirname, "public"), { etag: true, maxAge: "1h" }));

const PROVIDERS = [
  { name: "darkgpt.live", key: () => process.env.DARKGPT_API_KEY, url: "https://darkgpt.live/v1/chat/completions", model: () => process.env.DARKGPT_MODEL || "pixtral-12b", format: "openai", vision: true },
  { name: "groq", key: () => process.env.GROQ_API_KEY, url: "https://api.groq.com/openai/v1/chat/completions", model: () => "openai/gpt-oss-120b", format: "openai", vision: false },
  { name: "gemini", key: () => process.env.GEMINI_API_KEY, url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", model: () => "gemini-2.5-flash", format: "gemini", vision: true }
];

const personas = {
  normal: "Be a helpful, natural, capable assistant. Answer directly and adapt detail to the task.",
  coder: "Act as a senior full-stack software engineer. Inspect requirements carefully, write complete working code, explain root causes, preserve existing behavior, validate inputs, handle errors, and never invent APIs or claim untested code was tested.",
  teacher: "Teach patiently, using clear steps and practical examples. Explain the reason behind each step.",
  professional: "Use a polished professional tone, concise structure, and actionable recommendations.",
  creative: "Be imaginative and original while following the user's exact creative brief.",
  funny: "Use light, appropriate humor without sacrificing accuracy.",
  researcher: "Separate verified facts from uncertainty. Explain evidence and limitations."
};

function textFromOpenAI(data) {
  const value = data?.choices?.[0]?.message?.content;
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map((p) => typeof p === "string" ? p : (p?.text || "")).join("");
  return "";
}
function textFromGemini(data) {
  return (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || "").join("");
}
function cleanImage(image) {
  if (!image || typeof image.data !== "string") return null;
  const match = image.data.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  if (match[2].length > 9_000_000) throw new Error("Image is too large. Please attach an image under 6 MB.");
  return { mimeType: match[1], data: match[2], dataUrl: image.data };
}
function makeOpenAIMessages(messages, systemPrompt, image) {
  const out = [{ role: "system", content: systemPrompt }];
  messages.forEach((m, i) => {
    const role = m.role === "assistant" ? "assistant" : "user";
    if (image && i === messages.length - 1 && role === "user") {
      out.push({ role, content: [
        { type: "text", text: m.content },
        { type: "image_url", image_url: { url: image.dataUrl } }
      ] });
    } else out.push({ role, content: m.content });
  });
  return out;
}
function makeGeminiBody(messages, systemPrompt, image) {
  return {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: messages.map((m, i) => {
      const parts = [{ text: m.content }];
      if (image && i === messages.length - 1 && m.role === "user") {
        parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
      }
      return { role: m.role === "assistant" ? "model" : "user", parts };
    }),
    generationConfig: { temperature: 0.7, maxOutputTokens: 8192 }
  };
}
function parseSSEBlock(block, provider, onToken) {
  const line = block.split("\n").find((v) => v.trim().startsWith("data:"));
  if (!line) return;
  const raw = line.trim().slice(5).trim();
  if (!raw || raw === "[DONE]") return;
  let json;
  try { json = JSON.parse(raw); } catch { return; }
  const piece = provider.format === "gemini"
    ? textFromGemini(json)
    : (typeof json?.choices?.[0]?.delta?.content === "string"
      ? json.choices[0].delta.content
      : Array.isArray(json?.choices?.[0]?.delta?.content)
        ? json.choices[0].delta.content.map((p) => p?.text || "").join("")
        : "");
  if (piece) onToken(piece);
}
async function streamProvider(provider, messages, systemPrompt, image, signal, onToken) {
  const key = provider.key();
  if (!key) throw new Error("API key is not configured.");
  let url = provider.url;
  const headers = { "Content-Type": "application/json", Accept: "text/event-stream" };
  let body;
  if (provider.format === "gemini") {
    headers["x-goog-api-key"] = key;
    url = url.replace(":generateContent", ":streamGenerateContent") + "?alt=sse";
    body = makeGeminiBody(messages, systemPrompt, image);
  } else {
    headers.Authorization = "Bearer " + key;
    body = {
      model: provider.model(),
      messages: makeOpenAIMessages(messages, systemPrompt, image),
      temperature: 0.7,
      stream: true
    };
  }
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
  if (!response.ok) {
    const raw = await response.text();
    let detail = raw;
    try {
      const parsed = JSON.parse(raw);
      detail = parsed?.error?.message || parsed?.error?.status || parsed?.message || raw;
    } catch {}
    throw new Error(String(detail || ("Provider HTTP " + response.status)).slice(0, 500));
  }
  if (!response.body) throw new Error("Provider returned an empty stream.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emitted = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    buffer = (buffer + decoder.decode(part.value, { stream: true })).replace(/\r\n/g, "\n");
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || "";
    for (const block of blocks) {
      const before = emitted;
      parseSSEBlock(block, provider, (token) => { emitted += token.length; onToken(token); });
      if (emitted > before) continue;
    }
  }
  if (buffer.trim()) parseSSEBlock(buffer, provider, (token) => { emitted += token.length; onToken(token); });
  if (!emitted) throw new Error("Provider returned an empty answer.");
}

app.get("/api/health", (_req, res) => {
  res.json({
    name: "DARK GPT",
    status: "online",
    streaming: true,
    capabilities: ["chat", "coding", "vision", "markdown", "code-copy", "url-links", "image-video-previews", "local-history", "voice"],
    providers: {
      darkgpt: { configured: Boolean(process.env.DARKGPT_API_KEY), model: process.env.DARKGPT_MODEL || "pixtral-12b" },
      groq: { configured: Boolean(process.env.GROQ_API_KEY), model: "openai/gpt-oss-120b" },
      gemini: { configured: Boolean(process.env.GEMINI_API_KEY), model: "gemini-2.5-flash" }
    }
  });
});

app.post("/api/chat", async (req, res) => {
  const body = req.body || {};
  const incoming = Array.isArray(body.messages) ? body.messages : (typeof body.message === "string" ? [{ role: "user", text: body.message }] : []);
  if (!incoming.length || incoming.length > 40) return res.status(400).json({ error: "Send between 1 and 40 chat messages." });
  const messages = [];
  for (const item of incoming) {
    if (!item || !["user", "ai", "assistant"].includes(item.role)) continue;
    const content = typeof item.text === "string" ? item.text : (typeof item.content === "string" ? item.content : "");
    if (!content.trim() || content.length > 24000) continue;
    messages.push({ role: item.role === "ai" ? "assistant" : item.role, content });
  }
  if (!messages.some((m) => m.role === "user")) return res.status(400).json({ error: "A user message is required." });
  const lastUser = messages.filter((m) => m.role === "user").at(-1);
  const image = cleanImage(body.image);
  if (body.image && !image) return res.status(400).json({ error: "The attached image format is not supported." });
  const requested = String(body.model || "auto").toLowerCase();
  const order = requested === "groq" ? ["groq", "darkgpt.live", "gemini"] : requested === "gemini" ? ["gemini", "darkgpt.live", "groq"] : ["darkgpt.live", "groq", "gemini"];
  const providers = order.map((name) => PROVIDERS.find((p) => p.name === name)).filter((p) => p && p.key() && (!image || p.vision));
  if (!providers.length) return res.status(503).json({ error: image ? "No configured vision-capable provider is available. Configure DARKGPT_API_KEY or GEMINI_API_KEY." : "No AI provider is configured. Add a provider key in Render environment variables." });
  const style = String(body.style || "normal").toLowerCase();
  const coding = /\b(code|coding|javascript|typescript|python|html|css|sql|api|debug|bug|website|app|function|program|script|github|render|deploy|terminal|npm|node)\b/i.test(lastUser.content);
  const systemPrompt = [
    "You are DARK GPT, an independent AI assistant built by FACELESS TECH. Never claim to be ChatGPT or another product. Be as capable, clear, and natural as a leading conversational assistant.",
    "CURRENT DATE: " + new Date().toISOString().slice(0, 10) + ".",
    CHAT_RULES,
    coding ? CODING_RULES : "",
    personas[style] || personas.normal,
    "RESPONSE RULES: Answer the user's actual request. Use Markdown headings, lists, tables, and fenced code when helpful. For code, provide complete runnable solutions, explain assumptions, preserve existing architecture, and never invent test results. For URLs, distinguish a link from verified page contents. When a URL is provided, explain what you can and cannot inspect. Never fabricate live web access. For images, describe visible content when supplied. Do not claim to generate or attach media unless the feature actually did so. Be honest about provider limitations and uncertainty."
  ].filter(Boolean).join("\n\n");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error("AI request timed out after 90 seconds.")), 90000);
  let streamStarted = false;
  let outputLength = 0;
  res.on("close", () => { if (!res.writableEnded) controller.abort(); });
  try {
    for (const provider of providers) {
      try {
        await streamProvider(provider, messages, systemPrompt, image, controller.signal, (token) => {
          if (!streamStarted) {
            streamStarted = true;
            res.status(200);
            res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
            res.setHeader("Cache-Control", "no-cache, no-transform");
            res.setHeader("Connection", "keep-alive");
            res.flushHeaders?.();
          }
          outputLength += token.length;
          res.write("data: " + JSON.stringify({ text: token, provider: provider.name }) + "\n\n");
        });
        if (streamStarted) {
          res.write("data: [DONE]\n\n");
          return res.end();
        }
      } catch (error) {
        if (controller.signal.aborted) throw error;
        console.error("DARK GPT provider failed:", provider.name, error.message);
        if (streamStarted) {
          res.write("data: " + JSON.stringify({ error: "The connection was interrupted while generating the answer." }) + "\n\n");
          res.write("data: [DONE]\n\n");
          return res.end();
        }
      }
    }
    if (!streamStarted) return res.status(502).json({ error: "All configured providers failed. Check provider credits, model access, and Render logs." });
  } catch (error) {
    if (!res.headersSent) return res.status(504).json({ error: error.message || "The AI request timed out." });
    if (!res.writableEnded) {
      res.write("data: " + JSON.stringify({ error: error.message || "The request was interrupted." }) + "\n\n");
      res.end();
    }
  } finally {
    clearTimeout(timeout);
  }
});

app.get("*", (req, res) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API route not found." });
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.listen(PORT, "0.0.0.0", () => console.log("DARK GPT listening on port " + PORT));
