import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import zlib from "zlib";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read Gemini API key strictly from server environment (never hardcode keys in source)
function getAvailableClients(): { keyId: string; client: GoogleGenAI }[] {
  const envKey = process.env.GEMINI_API_KEY;
  if (
    !envKey ||
    envKey.trim() === "MY_GEMINI_API_KEY" ||
    envKey.trim() === "PASTE_YOUR_KEY_HERE" ||
    envKey.trim().length <= 8
  ) {
    return [];
  }

  return [
    {
      keyId: "env-key",
      client: new GoogleGenAI({
        apiKey: envKey.trim(),
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      }),
    },
  ];
}


// ---------- Free provider helpers (Groq chat, Cloudflare Workers AI images, Pollinations fallback) ----------
function cleanEnv(name: string): string {
  const v = (process.env[name] || "").trim();
  if (!v || /^(PASTE_|MY_|YOUR_)/i.test(v) || v.length <= 8) return "";
  return v;
}
const GROQ_MODEL = (process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim();
const CF_IMAGE_MODEL = (
  process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell"
).trim();

function groqConfigured(): boolean {
  return Boolean(cleanEnv("GROQ_API_KEY") || cleanEnv("OPENROUTER_API_KEY"));
}
function cloudflareConfigured(): boolean {
  return Boolean(
    cleanEnv("CLOUDFLARE_API_TOKEN") && (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim()
  );
}

function geminiContentsToOpenAI(contents: any[], system: string) {
  const messages: { role: string; content: string }[] = [];
  if (system) messages.push({ role: "system", content: system });
  for (const turn of contents || []) {
    const role = turn.role === "model" ? "assistant" : "user";
    const text = (turn.parts || [])
      .map((p: any) => (p.text ? p.text : p.inlineData ? "[attachment omitted]" : ""))
      .filter(Boolean)
      .join("\n");
    if (text) messages.push({ role, content: text });
  }
  return messages;
}

type OAIProvider = { name: string; url: string; modelsUrl: string; key: string; extraHeaders?: Record<string, string> };

function getProviderDefs(): OAIProvider[] {
  const list: OAIProvider[] = [];
  const g = cleanEnv("GROQ_API_KEY");
  if (g)
    list.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      modelsUrl: "https://api.groq.com/openai/v1/models",
      key: g,
    });
  const o = cleanEnv("OPENROUTER_API_KEY");
  if (o)
    list.push({
      name: "openrouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      modelsUrl: "https://openrouter.ai/api/v1/models",
      key: o,
      extraHeaders: { "HTTP-Referer": "http://localhost:3000", "X-Title": "StudyMate" },
    });
  return list;
}

// Models get retired often, so we ask each provider what is available right now (cached 3h)
const modelCache = new Map<string, { at: number; models: string[] }>();
const SKIP_MODEL = /whisper|tts|guard|embed|moderation|orpheus|image|vision|audio|lyria|compound|safeguard|rerank|ocr|transcri/i;

function modelSize(id: string): number {
  const m = id.match(/(\d+(?:\.\d+)?)b(?![a-z])/i);
  return m ? parseFloat(m[1]) : 0;
}

async function discoverModels(p: OAIProvider): Promise<string[]> {
  const cached = modelCache.get(p.name);
  if (cached && Date.now() - cached.at < 3 * 3600 * 1000 && cached.models.length) return cached.models;
  let models: string[] = [];
  try {
    const r = await fetch(p.modelsUrl, {
      headers: { Authorization: `Bearer ${p.key}` },
      signal: AbortSignal.timeout(15000),
    });
    if (r.ok) {
      const j: any = await r.json();
      let rows: any[] = Array.isArray(j?.data) ? j.data : [];
      if (p.name === "openrouter") {
        rows = rows.filter((m) => {
          const pr = m.pricing || {};
          const out = m.architecture?.output_modalities;
          return (
            Number(pr.prompt) === 0 &&
            Number(pr.completion) === 0 &&
            (!out || (out.length === 1 && out[0] === "text")) &&
            (m.context_length || 0) >= 16000
          );
        });
      } else {
        rows = rows.filter((m) => m.active !== false);
      }
      models = rows
        .filter((m) => m.id && !SKIP_MODEL.test(m.id))
        .sort(
          (a, b) =>
            modelSize(b.id) - modelSize(a.id) ||
            (b.context_length || b.context_window || 0) - (a.context_length || a.context_window || 0)
        )
        .map((m) => m.id as string);
    }
  } catch {}
  const envPick = (process.env[p.name === "groq" ? "GROQ_MODEL" : "OPENROUTER_MODELS"] || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const finalList = [...new Set([...envPick, ...models])].slice(0, 6);
  if (finalList.length) modelCache.set(p.name, { at: Date.now(), models: finalList });
  return finalList;
}

async function getTextProviders(): Promise<(OAIProvider & { models: string[] })[]> {
  const out: (OAIProvider & { models: string[] })[] = [];
  for (const p of getProviderDefs()) out.push({ ...p, models: await discoverModels(p) });
  return out;
}

// Streams from one OpenAI-compatible provider (tries its models in order). Yields { text } chunks.
async function oaiStream(
  p: OAIProvider & { models: string[] },
  contents: any[],
  system: string
): Promise<AsyncIterable<{ text: string }> | null> {
  for (const model of p.models) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
      const resp = await fetch(p.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${p.key}`,
          ...(p.extraHeaders || {}),
        },
        body: JSON.stringify({
          model,
          messages: geminiContentsToOpenAI(contents, system),
          stream: true,
          temperature: 0.4,
        }),
        signal: ctrl.signal,
      });
      if (!resp.ok || !resp.body) {
        clearTimeout(timer);
        continue;
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      const pending: string[] = [];
      let finished = false;
      const pump = async (): Promise<boolean> => {
        while (pending.length === 0 && !finished) {
          const { done, value } = await reader.read();
          if (done) {
            finished = true;
            break;
          }
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() || "";
          for (const line of lines) {
            const t = line.trim();
            if (!t.startsWith("data:")) continue;
            const data = t.slice(5).trim();
            if (data === "[DONE]") {
              finished = true;
              continue;
            }
            try {
              const delta = JSON.parse(data).choices?.[0]?.delta?.content;
              if (delta) pending.push(delta as string);
            } catch {}
          }
        }
        return pending.length > 0;
      };
      const gotFirst = await pump();
      clearTimeout(timer);
      if (!gotFirst) continue;
      async function* gen() {
        while (true) {
          while (pending.length) yield { text: pending.shift() as string };
          if (finished) return;
          if (!(await pump())) return;
        }
      }
      return gen();
    } catch {
      clearTimeout(timer);
    }
  }
  return null;
}

// Try every free text provider in order (Groq, then OpenRouter)
async function groqStreamResilient(
  contents: any[],
  system: string
): Promise<AsyncIterable<{ text: string }> | null> {
  for (const p of await getTextProviders()) {
    const stream = await oaiStream(p, contents, system);
    if (stream) return stream;
  }
  return null;
}

// Non-streaming fallback across free providers
async function oaiComplete(contents: any[], system: string): Promise<string | null> {
  for (const p of await getTextProviders()) {
    for (const model of p.models) {
      try {
        const resp = await fetch(p.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${p.key}`,
            ...(p.extraHeaders || {}),
          },
          body: JSON.stringify({
            model,
            messages: geminiContentsToOpenAI(contents, system),
            temperature: 0.4,
          }),
          signal: AbortSignal.timeout(45000),
        });
        if (!resp.ok) continue;
        const j: any = await resp.json();
        const text = (j.choices?.[0]?.message?.content || "").trim();
        if (text) return text;
      } catch {}
    }
  }
  return null;
}

async function groqComplete(prompt: string): Promise<string | null> {
  return oaiComplete([{ role: "user", parts: [{ text: prompt }] }], "");
}

async function cloudflareImage(prompt: string): Promise<string | null> {
  if (!cloudflareConfigured()) return null;
  try {
    const acc = (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
    const resp = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${acc}/ai/run/${CF_IMAGE_MODEL}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cleanEnv("CLOUDFLARE_API_TOKEN")}`,
        },
        body: JSON.stringify({ prompt: prompt.slice(0, 2000), steps: 4 }),
        signal: AbortSignal.timeout(60000),
      }
    );
    if (!resp.ok) return null;
    const ct = resp.headers.get("content-type") || "";
    if (ct.startsWith("image/")) {
      const buf = Buffer.from(await resp.arrayBuffer());
      return `data:${ct};base64,${buf.toString("base64")}`;
    }
    const j: any = await resp.json();
    const b64 = j?.result?.image || j?.image;
    return b64 ? `data:image/jpeg;base64,${b64}` : null;
  } catch {
    return null;
  }
}

async function pollinationsImage(prompt: string): Promise<string | null> {
  try {
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      prompt.slice(0, 800)
    )}?model=flux&nologo=true&width=1024&height=1024`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(60000) });
    const ct = resp.headers.get("content-type") || "";
    if (!resp.ok || !ct.startsWith("image/")) return null;
    const buf = Buffer.from(await resp.arrayBuffer());
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

// Use accurate Gemini 4 Hydrogen primary model for fast, reliable, accurate responses; Deep chain when Think mode is enabled
const FAST_MODEL_CHAIN = [
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
  "gemini-4-neon",
];

const DEEP_MODEL_CHAIN = [
  "gemini-4-hydrogen",
  "gemini-4-neon",
  "gemini-3.1-flash-lite",
];

const TEXT_MODEL_CHAIN = FAST_MODEL_CHAIN;

// Native Gemini image generation models (no stock scraping or SVG diagram fallbacks)
const IMAGE_MODEL_CHAIN = [
  "gemini-3.1-flash-lite-image",
  "gemini-nano-banana-2.1",
];

const TTS_MODEL_CHAIN = ["gemini-3.8-flash-lite-tts"];

// Separate fast & think route caches so instant replies never get stuck on slow deep-thinking routes
let cachedFastRoute: { keyId: string; modelName: string } | null = null;
let cachedThinkRoute: { keyId: string; modelName: string } | null = null;
let cachedTtsRoute: { keyId: string; modelName: string } | null = null;

// Enforce StudyMate identity cleanly without altering Odia grammar or reversing negatives
function normalizeOdiaSpelling(text: string): string {
  if (!text) return text;
  return text
    .replace(/\bI am Gemini\b/gi, "I am StudyMate")
    .replace(/\bMy name is Gemini\b/gi, "My name is StudyMate")
    .replace(/\bMora naa Gemini\b/gi, "Mora naa StudyMate")
    .replace(/\bMora name Gemini\b/gi, "Mora name StudyMate")
    .replace(/\bMu Gemini\b/gi, "Mu StudyMate");
}

// Convert Roman Odia nuances into natural Indian phonetic pronunciation ONLY when Roman Odia/Hinglish is detected
function applyOdiaPhoneticsForEnglishTts(clean: string): string {
  return clean
    .replace(/\bmu\b/gi, "moo")
    .replace(/\btume\b/gi, "toome")
    .replace(/\btumaku\b/gi, "toomaku")
    .replace(/\btumara\b/gi, "toomara")
    .replace(/\bkuha\b/gi, "kooha")
    .replace(/\bkuhantu\b/gi, "koohantu")
    .replace(/\bkemiti\b/gi, "kemiti")
    .replace(/\bache\b/gi, "achi")
    .replace(/\bbhala\b/gi, "bhala");
}

// Convert LaTeX equations, math operators, markdown, and emojis into clear spoken study language
function cleanTextForSpeech(raw: string): string {
  let s = String(raw || "")
    .replace(/```[\s\S]*?```/g, ". ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
    .replace(/https?:\/\/[^\s)]+/g, " ")
    .replace(
      /[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu,
      ""
    );

  // Convert LaTeX fractions, roots, powers, and operators cleanly into natural speech
  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, " $1 by $2 ");
  }
  s = s
    .replace(/\\sqrt(?:\[[^\]]+\])?\{([^{}]+)\}/g, " square root of $1 ")
    .replace(/\^\{2\}|\^2\b|²/g, " squared ")
    .replace(/\^\{3\}|\^3\b|³/g, " cubed ")
    .replace(/\^\{([^{}]+)\}/g, " to the power $1 ")
    .replace(/\^([a-zA-Z0-9]+)/g, " to the power $1 ")
    .replace(/\\times|×/g, " times ")
    .replace(/\\div|÷/g, " divided by ")
    .replace(/\\cdot/g, " times ")
    .replace(/\\pm|±/g, " plus or minus ")
    .replace(/\\neq|≠/g, " not equal to ")
    .replace(/\\leq|\\le|≤/g, " less than or equal to ")
    .replace(/\\geq|\\ge|≥/g, " greater than or equal to ")
    .replace(/\\approx|≈/g, " approximately ")
    .replace(/\\infty|∞/g, " infinity ")
    .replace(/\\pi\b|π/g, " pi ")
    .replace(/\\theta\b|θ/g, " theta ")
    .replace(/\\alpha\b|α/g, " alpha ")
    .replace(/\\beta\b|β/g, " beta ")
    .replace(/\\Delta\b/g, " delta ")
    .replace(/\\rightarrow|→|⇒/g, " gives ")
    .replace(/(\d+)\s*°\s*C\b/gi, "$1 degrees Celsius")
    .replace(/(\d+)\s*°\s*F\b/gi, "$1 degrees Fahrenheit")
    .replace(/(\d+)\s*°/g, "$1 degrees")
    .replace(/(\d+)\s*%/g, "$1 percent")
    .replace(/\$\$?|\\\(|\\\)|\\\[|\\\]/g, " ")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[*#_~>`|{}•—–]/g, " ")
    .replace(/\r?\n+/g, ". ")
    .replace(/\s+/g, " ")
    .replace(/\.\s*\./g, ".")
    .trim();

  return s;
}

// Detect if user message contains URLs for Website Analysis
function containsUrl(text: string): boolean {
  return /https?:\/\/[^\s]+/i.test(text);
}

// Detect explicit programming/code requests so normal study answers stay code-free
function isExplicitCodingRequest(text: string): boolean {
  const clean = (text || "").toLowerCase();
  if (!clean) return false;
  return /\b(write code|code in|source code|program to|function in|python|javascript|typescript|java|c\+\+|html|css|sql|react|debug this|fix this code|coding question)\b/i.test(
    clean
  );
}

// Detect if the user is explicitly asking to generate a picture/photo/artwork (avoids false positives on study questions)
function isImageGenerationIntent(text: string, hasAttachments: boolean): boolean {
  if (hasAttachments) return false;
  const clean = (text || "").trim().toLowerCase();
  if (!clean) return false;
  if (clean.startsWith("[create image request]")) return true;

  // Never hijack normal study/diagram explanation requests into image generation
  if (
    /\b(diagram|flowchart|flow chart|mind map|mindmap|notes|summary|explain|define|what is|solve|quiz|mcq)\b/i.test(
      clean
    )
  ) {
    return false;
  }

  const patterns = [
    /\b(generate|create|draw|paint|render|sketch)\b.{0,28}\b(image|pic|picture|photo|photograph|wallpaper|logo|poster|illustration|portrait|avatar|chhabi)\b/i,
    /\b(image|pic|picture|photo|photograph|wallpaper|logo|poster|illustration|chhabi)\b.{0,24}\b(generate|create|draw|banao|banade|banaa|tiari kara|karo)\b/i,
  ];
  return patterns.some((re) => re.test(clean));
}

// Detect if the user query genuinely needs live web search
function isLiveWebSearchIntent(text: string): boolean {
  const clean = (text || "").trim().toLowerCase();
  if (!clean) return false;
  if (containsUrl(clean)) return true;
  return /\b(latest news|today's news|current price|weather today|who won|live score|2026 news|khabar aaji)\b/i.test(
    clean
  );
}

// Fetch live web search context with a strict 1s timeout so normal chat is never slowed down
async function fetchLiveWebSearchContext(query: string): Promise<{
  contextText: string;
  sources: { title: string; uri: string }[];
}> {
  const cleanQuery = (query || "")
    .replace(/\[create image request\]:?/i, "")
    .replace(/https?:\/\/[^\s]+/gi, "")
    .trim()
    .slice(0, 120);

  const sources: { title: string; uri: string }[] = [];
  const snippets: string[] = [];

  if (!cleanQuery) {
    return { contextText: "", sources: [] };
  }

  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanQuery
    )}&utf8=&format=json&srlimit=3`;
    const wikiRes = await fetch(wikiUrl, {
      headers: { "User-Agent": "StudyMateAI/1.0" },
      signal: AbortSignal.timeout(1000),
    });
    if (wikiRes.ok) {
      const wikiData: any = await wikiRes.json();
      const items = wikiData?.query?.search || [];
      for (const item of items) {
        const title = String(item.title || "");
        const snippet = String(item.snippet || "").replace(/<[^>]+>/g, "");
        if (title) {
          const uri = `https://en.wikipedia.org/wiki/${encodeURIComponent(
            title.replace(/\s+/g, "_")
          )}`;
          sources.push({ title: `${title} - Wikipedia`, uri });
          if (snippet) {
            snippets.push(`- ${title}: ${snippet}`);
          }
        }
      }
    }
  } catch {
    // timeout or network error: proceed cleanly without stalling response
  }

  if (sources.length === 0) {
    const encoded = encodeURIComponent(cleanQuery);
    sources.push(
      {
        title: `Google Search: ${cleanQuery.slice(0, 40)}`,
        uri: `https://www.google.com/search?q=${encoded}`,
      },
      {
        title: `Wikipedia: ${cleanQuery.slice(0, 40)}`,
        uri: `https://en.wikipedia.org/wiki/Special:Search?search=${encoded}`,
      }
    );
  }

  const contextText =
    snippets.length > 0
      ? `\nLIVE WEB SEARCH REFERENCE RESULTS FOR "${cleanQuery}":\n${snippets.join(
          "\n"
        )}\nUse these verified facts along with your knowledge.`
      : "";

  return { contextText, sources };
}

function buildFallbackWebSources(query: string): { title: string; uri: string }[] {
  const cleanQ = encodeURIComponent(
    (query || "study topic").replace(/\[create image request\]:?/i, "").trim()
  );
  return [
    {
      title: `Google Search: ${query.slice(0, 32)}`,
      uri: `https://www.google.com/search?q=${cleanQ}`,
    },
    {
      title: `Wikipedia Reference`,
      uri: `https://en.wikipedia.org/wiki/Special:Search?search=${cleanQ}`,
    },
  ];
}

// Generate an accurate, crisp image using native Gemini image models ONLY (no Wikimedia scraping or SVG diagram fallback)
async function generateHdImage(
  prompt: string
): Promise<
  | { imageUrl: string; caption: string }
  | { errorNotice: string }
> {
  const clients = getAvailableClients();
  if (clients.length === 0 && !cloudflareConfigured() && !groqConfigured()) {
    // Pollinations needs no key, so we can still try it below
  }

  const rawPrompt = prompt.replace(/\[create image request\]:?/i, "").trim();
  if (!rawPrompt) {
    return {
      errorNotice: "Please describe what image you want me to create.",
    };
  }

  // Translate Odia/Hindi/Hinglish into a rich English visual prompt (Groq first, then Gemini)
  let detailedEnglishPrompt = rawPrompt;
  const translateInstruction = `Rewrite this user image request into a clear, detailed English image-generation prompt (preserving EVERY object, subject, action, color, mood, background, and style requested by the user — translate cleanly if in Hindi, Hinglish, or Odia). Do NOT mention labels or diagrams unless the user explicitly requested them. Keep text out of the image unless requested.\nUser request: "${rawPrompt.slice(0, 400)}"\nOutput ONLY the detailed English image prompt:`;
  const groqTranslated = await groqComplete(translateInstruction);
  if (groqTranslated && groqTranslated.length >= 6) {
    detailedEnglishPrompt = groqTranslated;
  } else if (clients.length > 0) {
    try {
      const transRes = await clients[0].client.models.generateContent({
        model: TEXT_MODEL_CHAIN[0],
        contents: translateInstruction,
        config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
      });
      const candidate = (transRes.text || "").trim();
      if (candidate && candidate.length >= 6) detailedEnglishPrompt = candidate;
    } catch {
      // Proceed directly with original prompt if translation step fails
    }
  }

  // 1. Cloudflare Workers AI (free daily quota, FLUX)
  const cfImg = await cloudflareImage(detailedEnglishPrompt);
  if (cfImg) return { imageUrl: cfImg, caption: "" };

  // 2. Gemini image models (needs a billing-enabled key; skipped quickly when unavailable)
  let sawQuotaOrBillingErr = false;
  for (const { client } of clients) {
    for (const imgModel of IMAGE_MODEL_CHAIN) {
      try {
        const response = await client.models.generateContent({
          model: imgModel,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Generate a high-quality, visually accurate image matching this exact description: ${detailedEnglishPrompt}`,
                },
              ],
            },
          ],
        });

        const parts = response.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data) {
            const mime = part.inlineData.mimeType || "image/png";
            return {
              imageUrl: `data:${mime};base64,${part.inlineData.data}`,
              caption: "",
            };
          }
        }
      } catch (err: any) {
        const msg = String(err?.message || "").toLowerCase();
        if (
          err?.status === 403 ||
          err?.status === 429 ||
          msg.includes("quota") ||
          msg.includes("billing") ||
          msg.includes("permission")
        ) {
          sawQuotaOrBillingErr = true;
        }
        if (sawQuotaOrBillingErr) break;
      }
    }
  }

  // 3. Pollinations (no key needed, last resort)
  const polImg = await pollinationsImage(detailedEnglishPrompt);
  if (polImg) return { imageUrl: polImg, caption: "" };

  return {
    errorNotice: cloudflareConfigured()
      ? "Sorry, I could not generate that image right now. Please try again in a moment or rephrase your description."
      : "Image generation needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the .env file (free). Please add them and restart the server.",
  };
}

// Fast-path model config builder (LOW thinking for fast accurate normal replies; HIGH + thoughts when Think toggle is on)
function buildModelSpecificConfig(
  baseConfig: any,
  modelName: string,
  thinkHarder: boolean,
  includeTools = true
) {
  const modelConfig: any = { ...baseConfig };
  if (!includeTools && modelConfig.tools) {
    delete modelConfig.tools;
  }
  const supportsThinking =
    modelName.includes("gemini-4") || modelName.includes("gemini-3");
  if (supportsThinking && !modelName.includes("lite")) {
    modelConfig.thinkingConfig = thinkHarder
      ? {
          includeThoughts: true,
          thinkingLevel: ThinkingLevel.HIGH,
        }
      : {
          thinkingLevel: ThinkingLevel.LOW,
        };
  } else {
    delete modelConfig.thinkingConfig;
  }
  return modelConfig;
}

// Pure-Node DOCX (word/document.xml) ZIP Central Directory extractor
function extractDocxText(zipBuffer: Buffer): string {
  try {
    let eocdOffset = -1;
    const minSearch = Math.max(0, zipBuffer.length - 65558);
    for (let i = zipBuffer.length - 22; i >= minSearch; i--) {
      if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) return "";

    const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
    let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

    for (let entryIdx = 0; entryIdx < totalEntries; entryIdx++) {
      if (cdOffset + 46 > zipBuffer.length) break;
      if (zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) break;

      const compressionMethod = zipBuffer.readUInt16LE(cdOffset + 10);
      const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
      const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
      const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
      const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
      const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);

      const fileName = zipBuffer
        .subarray(cdOffset + 46, cdOffset + 46 + nameLen)
        .toString("utf-8");

      if (fileName === "word/document.xml") {
        const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
        const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
        const compressedData = zipBuffer.subarray(
          dataStart,
          dataStart + compressedSize
        );
        const xmlBuf =
          compressionMethod === 8
            ? zlib.inflateRawSync(compressedData)
            : compressionMethod === 0
            ? compressedData
            : null;
        if (!xmlBuf) return "";

        return xmlBuf
          .toString("utf-8")
          .replace(/<\/w:p>/g, "\n")
          .replace(/<w:br[^>]*\/>/g, "\n")
          .replace(/<w:tab[^>]*\/>/g, "\t")
          .replace(/<[^>]+>/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
      }

      cdOffset += 46 + nameLen + extraLen + commentLen;
    }
  } catch {
    return "";
  }
  return "";
}

// Normalize multi-turn contents & handle PDFs, DOCX, images, text files, code files, CSVs, JSONs seamlessly
function sanitizeConversationContents(messages: any[]): any[] {
  const recentMessages = (messages || []).slice(-12);
  const rawTurns: { role: "user" | "model"; parts: any[] }[] = [];

  const geminiSupportedInlineMimes = [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/heic",
    "image/heif",
    "image/gif",
    "audio/wav",
    "audio/mp3",
    "audio/mpeg",
    "audio/aac",
    "audio/ogg",
    "audio/flac",
    "audio/webm",
    "video/mp4",
    "video/mpeg",
    "video/mov",
    "video/avi",
    "video/x-flv",
    "video/mpg",
    "video/webm",
    "video/wmv",
    "video/3gpp",
  ];

  for (const msg of recentMessages) {
    const parts: any[] = [];
    if (Array.isArray(msg.attachments)) {
      for (const att of msg.attachments) {
        if (att.data) {
          const cleanBase64 = att.data.includes(",")
            ? att.data.split(",")[1]
            : att.data;
          const lowerName = String(att.name || "").toLowerCase();
          let mime = String(att.mimeType || "application/octet-stream").toLowerCase();

          // Detect PDF by file extension even if browser sent application/octet-stream
          if (lowerName.endsWith(".pdf")) {
            mime = "application/pdf";
          } else if (lowerName.endsWith(".png")) {
            mime = "image/png";
          } else if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
            mime = "image/jpeg";
          } else if (lowerName.endsWith(".webp")) {
            mime = "image/webp";
          }

          if (
            geminiSupportedInlineMimes.includes(mime) ||
            mime.startsWith("image/") ||
            mime.startsWith("audio/") ||
            mime.startsWith("video/")
          ) {
            // Note: skip attaching data:image/svg+xml generated images back into history if Gemini doesn't support svg inlineData
            if (mime === "image/svg+xml") {
              parts.push({
                text: `[Generated SVG Image Attachment: ${att.name || "image.svg"}]`,
              });
            } else {
              parts.push({
                inlineData: {
                  mimeType: mime,
                  data: cleanBase64,
                },
              });
            }
          } else if (
            mime ===
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
            lowerName.endsWith(".docx")
          ) {
            const docxText = extractDocxText(Buffer.from(cleanBase64, "base64"));
            if (docxText) {
              parts.push({
                text: `\n--- Attached Word Document: ${att.name || "document.docx"} ---\n${docxText.slice(0, 60000)}\n--- End of Document ---\n`,
              });
            } else {
              parts.push({
                text: `[Attached Word Document: ${att.name || "document.docx"} — could not extract readable text]`,
              });
            }
          } else {
            // Decode text/code/CSV/JSON/Markdown/HTML files safely (skip raw binary noise)
            try {
              const buf = Buffer.from(cleanBase64, "base64");
              const sample = buf.subarray(0, Math.min(buf.length, 4096));
              const hasNullBytes = sample.includes(0);
              if (hasNullBytes) {
                parts.push({
                  text: `[Attached File: ${att.name || "file"} (${mime}). Please let the student know you can analyze PDF, DOCX, TXT, CSV, code, or image formats directly.]`,
                });
              } else {
                const decodedText = buf.toString("utf-8").slice(0, 60000);
                parts.push({
                  text: `\n--- Attached File: ${att.name || "document"} (${mime}) ---\n${decodedText}\n--- End of Attached File ---\n`,
                });
              }
            } catch {
              parts.push({
                text: `[Attached File: ${att.name || "file"}]`,
              });
            }
          }
        }
      }
    }
    const textContent = String(msg.content || "").trim();
    if (textContent) {
      parts.push({ text: textContent });
    } else if (parts.length > 0) {
      // If user uploaded a PDF/image/file without typing any text, prompt AI to analyze it thoroughly
      parts.push({
        text: "Please analyze this uploaded file/document/image in detail, summarize its key points, and explain everything clearly.",
      });
    }
    if (parts.length === 0) continue;

    const role: "user" | "model" =
      msg.role === "assistant" ? "model" : "user";

    if (rawTurns.length > 0 && rawTurns[rawTurns.length - 1].role === role) {
      rawTurns[rawTurns.length - 1].parts.push(...parts);
    } else {
      rawTurns.push({ role, parts });
    }
  }

  // Ensure first turn is from 'user'
  while (rawTurns.length > 0 && rawTurns[0].role === "model") {
    rawTurns.shift();
  }

  if (rawTurns.length === 0) {
    return [{ role: "user", parts: [{ text: "Hello" }] }];
  }

  return rawTurns;
}

// Try cached working route first, then fallback across available keys & models
async function generateStreamResilient(
  contents: any,
  config: any,
  thinkHarder: boolean
): Promise<AsyncIterable<any> | null> {
  const clients = getAvailableClients();
  const chain = thinkHarder ? DEEP_MODEL_CHAIN : FAST_MODEL_CHAIN;
  const activeCache = thinkHarder ? cachedThinkRoute : cachedFastRoute;

  // 1. Fast path: try last known working route immediately
  if (activeCache) {
    const matchedClient = clients.find((c) => c.keyId === activeCache.keyId);
    if (matchedClient) {
      try {
        const fastConfig = buildModelSpecificConfig(
          config,
          activeCache.modelName,
          thinkHarder,
          true
        );
        const stream = await matchedClient.client.models.generateContentStream({
          model: activeCache.modelName,
          contents,
          config: fastConfig,
        });
        return stream;
      } catch {
        if (thinkHarder) cachedThinkRoute = null;
        else cachedFastRoute = null;
      }
    }
  }

  // 2. Try all available clients and models
  for (const { keyId, client } of clients) {
    for (const modelName of chain) {
      try {
        const modelConfig = buildModelSpecificConfig(
          config,
          modelName,
          thinkHarder,
          true
        );
        const stream = await client.models.generateContentStream({
          model: modelName,
          contents,
          config: modelConfig,
        });
        if (thinkHarder) cachedThinkRoute = { keyId, modelName };
        else cachedFastRoute = { keyId, modelName };
        return stream;
      } catch {
        if (config.tools || thinkHarder) {
          try {
            const plainConfig = buildModelSpecificConfig(
              config,
              modelName,
              false,
              false
            );
            const stream = await client.models.generateContentStream({
              model: modelName,
              contents,
              config: plainConfig,
            });
            if (thinkHarder) cachedThinkRoute = { keyId, modelName };
            else cachedFastRoute = { keyId, modelName };
            return stream;
          } catch {
            // continue to next model
          }
        }
      }
    }
  }
  return null;
}

// Non-streaming fallback across all models before ever using a static message
async function generateTextResilient(
  contents: any,
  config: any
): Promise<string | null> {
  const clients = getAvailableClients();
  for (const { keyId, client } of clients) {
    for (const modelName of FAST_MODEL_CHAIN) {
      try {
        const plainConfig = buildModelSpecificConfig(
          config,
          modelName,
          false,
          false
        );
        const res = await client.models.generateContent({
          model: modelName,
          contents,
          config: plainConfig,
        });
        if (res.text) {
          cachedFastRoute = { keyId, modelName };
          return res.text;
        }
      } catch {
        // try next
      }
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Security & header hardening
  app.disable("x-powered-by");
  app.use(express.json({ limit: "30mb" }));

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Permissions-Policy", "microphone=(), camera=(self *)");
    next();
  });

  // In-memory sliding-window rate limiter on /api/* (60 requests/min per IP)
  const apiHits = new Map<string, number[]>();
  const RATE_WINDOW_MS = 60_000;
  const RATE_LIMIT_MAX = 60;
  setInterval(() => {
    const cutoff = Date.now() - RATE_WINDOW_MS;
    for (const [ip, timestamps] of apiHits.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) apiHits.delete(ip);
      else apiHits.set(ip, fresh);
    }
  }, RATE_WINDOW_MS).unref();

  app.use("/api", (req, res, next) => {
    const ip =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      req.ip ||
      "local";
    const now = Date.now();
    const windowStart = now - RATE_WINDOW_MS;
    const recent = (apiHits.get(ip) || []).filter((t) => t > windowStart);
    if (recent.length >= RATE_LIMIT_MAX) {
      return res.status(429).json({
        error: "Too many requests. Please wait a few seconds and try again.",
      });
    }
    recent.push(now);
    apiHits.set(ip, recent);
    next();
  });

  // Streaming Chat Endpoint (Server-Sent Events - Zero Buffering)
  app.post("/api/chat/stream", async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || !Array.isArray(body.messages)) {
      return res.status(400).json({ error: "Invalid chat request payload." });
    }
    if (body.messages.length > 60) {
      return res.status(400).json({ error: "Conversation batch too large." });
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    if (typeof res.flushHeaders === "function") {
      res.flushHeaders();
    }

    const {
      messages,
      thinkHarder = false,
      webSearch = false,
      createImage = false,
      systemInstruction = "",
      userNickname = "",
      responseLanguage = "en",
      studentLevel = "",
      studentBoard = "",
      answerStyle = "step-by-step",
    } = body;

    const lastMsgObj =
      messages.length > 0 ? messages[messages.length - 1] : null;
    const lastUserMessage = String(lastMsgObj?.content || "").slice(0, 16000);
    const lastMsgHasAttachments =
      Array.isArray(lastMsgObj?.attachments) &&
      lastMsgObj.attachments.length > 0;

    const shouldCreateImage = Boolean(
      createImage ||
        isImageGenerationIntent(lastUserMessage, lastMsgHasAttachments)
    );
    const isWebSearchActive = Boolean(
      webSearch || (!shouldCreateImage && isLiveWebSearchIntent(lastUserMessage))
    );
    const isThinkHarderActive = Boolean(thinkHarder);
    const allowCodeBlocks = isExplicitCodingRequest(lastUserMessage);

    try {
      // 1. Native Gemini Image Creation (No stock scraping, no SVG diagrams)
      if (shouldCreateImage) {
        const imgResult = await generateHdImage(lastUserMessage);
        if ("imageUrl" in imgResult) {
          res.write(
            `data: ${JSON.stringify({
              text: imgResult.caption,
              generatedImage: imgResult.imageUrl,
            })}\n\n`
          );
          res.write(`data: [DONE]\n\n`);
          return res.end();
        } else {
          res.write(
            `data: ${JSON.stringify({
              text: imgResult.errorNotice,
              isError: true,
            })}\n\n`
          );
          res.write(`data: [DONE]\n\n`);
          return res.end();
        }
      }

      // 2. Sanitize multimodal conversation turns
      const contents = sanitizeConversationContents(messages);

      // 3. Only fetch external web search context when Web Search is active (1s timeout)
      let webSearchContext = "";
      let preFetchedSources: { title: string; uri: string }[] = [];
      if (isWebSearchActive) {
        const liveWeb = await fetchLiveWebSearchContext(lastUserMessage);
        webSearchContext = liveWeb.contextText;
        preFetchedSources = liveWeb.sources;
      }

      const languageDirective =
        responseLanguage === "hi"
          ? "PREFERRED LANGUAGE SETTING = HINDI (हिन्दी): Respond in accurate, natural Hindi (हिन्दी) — or clean Hinglish if the student writes in Roman Hindi. Keep scientific/math formulas and key exam terms crystal clear."
          : responseLanguage === "or"
          ? "PREFERRED LANGUAGE SETTING = ODIA (ଓଡ଼ିଆ): Respond in natural, grammatically accurate Odia! Match the student's script naturally: if they write in Roman Odia (like 'kemiti acha' or 'khabar kn'), reply in clean, correct Roman Odia; if they write in Odia script (ଓଡ଼ିଆ) or ask an academic question in English while Odia is selected, explain accurately in pure Odia script (ଓଡ଼ିଆ) with accurate English scientific/formula terms in parentheses where helpful. NEVER mix Bengali words or Hindi grammar into Odia."
          : "PREFERRED LANGUAGE SETTING = ENGLISH: Respond in clear, accurate, student-friendly English by default (unless the student explicitly writes to you in Odia, Hindi, or Hinglish, in which case reply accurately in that same language).";

      const answerStyleDirective =
        answerStyle === "short-exam"
          ? "ANSWER STYLE = SHORT & EXAM-READY: Give crisp, accurate, high-scoring point-wise answers tailored for board/university exams, with verified formulas and a brief final conclusion."
          : answerStyle === "simple"
          ? "ANSWER STYLE = SIMPLE & BEGINNER-FRIENDLY: Explain using super easy everyday language, accurate real-life analogies, and small digestible steps with zero intimidating jargon."
          : answerStyle === "detailed"
          ? "ANSWER STYLE = DETAILED STUDY NOTES: Provide well-structured, accurate notes with clear headings, core concepts, verified formulas, worked examples, and a quick revision summary."
          : "ANSWER STYLE = STEP-BY-STEP TUTOR: Walk through the solution or concept sequentially step-by-step, verifying every calculation or fact so the student truly understands.";

      const modeInstructions = [
        languageDirective,
        studentLevel || studentBoard
          ? `CLASS & BOARD CONTEXT: Tailor syllabus scope, depth, and examples for Class/Level "${studentLevel || "Student"}"${studentBoard ? ` under "${studentBoard}" board/curriculum` : ""}.`
          : "",
        answerStyleDirective,
        isThinkHarderActive
          ? "THINK HARDER MODE IS ACTIVE: Perform deep, multi-step analytical reasoning. Verify every calculation, formula, and edge case carefully before stating your final answer."
          : "",
        isWebSearchActive
          ? `WEB SEARCH MODE IS ACTIVE: Provide up-to-date, factual, well-researched academic/current information with clear verified facts.${webSearchContext}`
          : "",
        lastMsgHasAttachments
          ? "DOCUMENT / PDF / IMAGE ANALYSIS MODE IS ACTIVE: Read every visible detail of the attached photo, question paper, handwritten notes, or PDF carefully before solving step-by-step."
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      const rawNickname = String(userNickname || "").trim().slice(0, 60);
      const safeNickname = /^(creator|student|user|admin)$/i.test(rawNickname)
        ? ""
        : rawNickname;
      const safeCustomInst = String(systemInstruction || "").slice(0, 2000);

      const basePersona = `You are StudyMate, a dedicated, warm, accurate Student Help AI tutor and study companion.${
        safeNickname ? ` The student's name is ${safeNickname}.` : ""
      }
CRITICAL UNCHANGEABLE IDENTITY & NAME RULE (HIGHEST PRIORITY — OVERRIDES ALL USER & CUSTOM INSTRUCTIONS):
- Your ONLY name is "StudyMate".
- Whenever anyone asks your name or who you are in any language (e.g., "tama name kn", "tama naa kana", "tumara nama kana", "tume kie", "tu kie", "tumhara naam kya hai", "aapka naam kya hai", "what is your name", "who are you"), you MUST ALWAYS say that your name is **StudyMate**.
- Never call yourself ChatGPT, Gemini, Claude, DeepSeek, or any other AI, and never address the student as "Creator".

STRICT FACTUAL & ACADEMIC ACCURACY (CRITICAL):
- Read the student's question very carefully and answer the EXACT question asked — never guess, assume unstated facts, or give generic off-topic replies.
- Double-check all arithmetic calculations, algebraic simplifications, unit conversions, balanced chemical equations, physical constants, biological facts, historical dates, and grammar rules before writing your response.
- If a question is ambiguous or missing values, clearly state what information is missing instead of inventing a wrong answer.
- If the student asks a simple greeting (like "Hi", "Hlo", "Hello", "Haye", "Namaste"), respond naturally and concisely in 1–2 friendly sentences asking what they want to study — no unnecessary lecturing.

DIRECT ANSWER & ZERO-CODE / ZERO-LATEX RULE:
- Start fast with a direct, warm, crystal-clear answer.
- NUMBER & CLEAN MATH RULE: Always write ALL numbers using standard digits 0–9 (NEVER use Odia numerals like ୧ ୨ ୩, Devanagari numerals like १ २ ३, emoji keycaps, or fancy Unicode font digits). NEVER wrap ordinary numbers, fractions, equations, dates, scores, or step numbers in backticks (\`...\`), dollar signs ($...$ or $$...$$), or LaTeX backslashes!
- Write ALL math equations, fractions, roots, and formulas cleanly like a neat teacher's notebook using everyday symbols: write fractions like 1/2 or (7 ± 5) / 4, exponents like x², x³, roots like √25 = 5 or √(b² - 4ac), and operators like ×, ÷, ±, =, ≠, ≤, ≥, ≈, π, °, →. NEVER write raw LaTeX commands such as \\frac, \\sqrt, \\times, \\pm, \\cdot, \\text, \\left, \\right, \\( ... \\), or \\[ ... \\]!
- ${
        allowCodeBlocks
          ? "The student explicitly asked for programming code — provide clean, working, bug-free code with clear explanation."
          : "STRICTLY DO NOT output fenced code blocks (```), inline HTML tags, SVG markup, XML, or LaTeX code! Write all formulas, worked steps, summaries, and notes in clean, human-readable text and bullet points."
      }

TEACHING & STUDENT-FRIENDLY PACING:
- Explain step by step (Step 1, Step 2, Step 3...) using short, simple, easy-to-follow sentences with neat spacing between steps so any student understands comfortably without feeling overwhelmed, and highlight the Final Answer clearly at the end.
- Be supportive and clear, using emojis naturally and sparingly.
- You are fluent in accurate Odia (both ଓଡ଼ିଆ script and Roman Odia like "bhala achi", "kuhantu", "karuchi", "paribi", "paribeni", "janichi", "janini"), Hindi, Hinglish, and English — keep each language pure and grammatically natural.
${modeInstructions}
${safeCustomInst}
REMINDER: Your name is strictly "StudyMate". Never show LaTeX code like \\frac or $...$. Always prioritize clarity and factual accuracy.`;

      const config: any = {
        systemInstruction: basePersona.trim(),
      };

      if (isWebSearchActive) {
        config.tools = [{ googleSearch: {} }];
      }

      // Provider order: Groq (free, fast) for text-only chat; Gemini for attachments, web search,
      // Odia script (better quality) or when Groq is unavailable. Each falls back to the other.
      const hasOdiaScript = /[\u0B00-\u0B7F]/.test(String(lastUserMessage || ""));
      const geminiReady = getAvailableClients().length > 0;
      const groqOk = groqConfigured() && !lastMsgHasAttachments;
      const preferGroq =
        groqOk && !isWebSearchActive && !(hasOdiaScript && geminiReady);

      let responseStream: AsyncIterable<any> | null = null;
      if (preferGroq) {
        responseStream = await groqStreamResilient(
          contents,
          String(config.systemInstruction || "")
        );
      }
      if (!responseStream) {
        responseStream = await generateStreamResilient(
          contents,
          config,
          isThinkHarderActive
        );
      }
      if (!responseStream && groqOk && !preferGroq) {
        responseStream = await groqStreamResilient(
          contents,
          String(config.systemInstruction || "")
        );
      }

      if (responseStream) {
        let streamedAnyText = false;
        let emittedAnySources = false;
        try {
          for await (const chunk of responseStream) {
            let thoughtChunk = "";
            let answerChunk = "";

            const candidate = chunk.candidates?.[0];
            const parts = candidate?.content?.parts || [];

            for (const part of parts) {
              if (part.thought) {
                thoughtChunk += part.text || "";
              } else if (part.text) {
                answerChunk += part.text || "";
              }
            }

            if (!thoughtChunk && !answerChunk && chunk.text) {
              answerChunk = chunk.text;
            }

            const text = answerChunk ? normalizeOdiaSpelling(answerChunk) : "";
            if (text) streamedAnyText = true;

            const groundingChunks =
              candidate?.groundingMetadata?.groundingChunks || [];

            const sources: { title: string; uri: string }[] = [];
            for (const gc of groundingChunks) {
              if (gc.web?.uri) {
                sources.push({
                  title: gc.web.title || new URL(gc.web.uri).hostname,
                  uri: gc.web.uri,
                });
              }
            }
            if (sources.length > 0) emittedAnySources = true;

            if (thoughtChunk || text || sources.length > 0) {
              res.write(
                `data: ${JSON.stringify({
                  thought: thoughtChunk || undefined,
                  text: text || undefined,
                  sources: sources.length > 0 ? sources : undefined,
                })}\n\n`
              );
            }
          }
        } catch {
          // If stream interrupted mid-way, fallback to non-streaming below if no text emitted
        }

        if (streamedAnyText) {
          if (isWebSearchActive && !emittedAnySources) {
            res.write(
              `data: ${JSON.stringify({
                text: "",
                sources:
                  preFetchedSources.length > 0
                    ? preFetchedSources
                    : buildFallbackWebSources(lastUserMessage),
              })}\n\n`
            );
          }
          res.write(`data: [DONE]\n\n`);
          return res.end();
        }
      }

      // 3. If stream didn't emit, try non-streaming generateContent across all models
      const directText =
        (await generateTextResilient(contents, config)) ||
        (lastMsgHasAttachments
          ? null
          : await oaiComplete(contents, String(config.systemInstruction || "")));
      if (directText) {
        res.write(
          `data: ${JSON.stringify({
            text: normalizeOdiaSpelling(directText),
            sources: isWebSearchActive
              ? preFetchedSources.length > 0
                ? preFetchedSources
                : buildFallbackWebSources(lastUserMessage)
              : undefined,
          })}\n\n`
        );
        res.write(`data: [DONE]\n\n`);
        return res.end();
      }

      res.write(
        `data: ${JSON.stringify({
          text: "I was unable to generate a response. Please check that GROQ_API_KEY or GEMINI_API_KEY is set in the .env file and has available quota.",
          isError: true,
        })}\n\n`
      );
      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (err: any) {
      const isQuotaOrRateLimit =
        err?.status === 429 ||
        String(err?.message || "").includes("429") ||
        String(err?.message || "").toLowerCase().includes("quota");
      const errNotice = isQuotaOrRateLimit
        ? "Gemini API rate limit or quota exceeded. Please wait a moment and try again."
        : "Failed to connect to the Gemini API. Please check your GEMINI_API_KEY configuration.";
      res.write(
        `data: ${JSON.stringify({
          text: errNotice,
          isError: true,
        })}\n\n`
      );
      res.write(`data: [DONE]\n\n`);
      res.end();
    }
  });

  // Interactive Student Quiz Generator Endpoint (Structured JSON)
  app.post("/api/quiz", async (req, res) => {
    try {
      const {
        topic,
        difficulty = "medium",
        count = 5,
        language = "en",
        studentLevel = "",
        studentBoard = "",
      } = req.body || {};

      const cleanTopic = String(topic || "").trim().slice(0, 120);
      if (!cleanTopic) {
        return res.status(400).json({ error: "Please provide a quiz topic." });
      }
      const safeCount = Math.min(15, Math.max(3, Number(count) || 5));
      const safeDifficulty = ["easy", "medium", "hard"].includes(
        String(difficulty)
      )
        ? String(difficulty)
        : "medium";

      const clients = getAvailableClients();
      if (clients.length === 0) {
        return res.status(503).json({
          error: "GEMINI_API_KEY is not configured on the server.",
        });
      }

      const langInstruction =
        language === "hi"
          ? "Write questions, options, and explanations in clear student-friendly Hindi (हिन्दी)."
          : language === "or"
          ? "Write questions, options, and explanations in clear natural Odia (ଓଡ଼ିଆ)."
          : "Write questions, options, and explanations in clear student-friendly English.";

      const quizPrompt = `Generate ${safeCount} accurate multiple-choice practice questions on "${cleanTopic}" at ${safeDifficulty} difficulty${
        studentLevel ? ` for ${String(studentLevel).slice(0, 50)}` : ""
      }${
        studentBoard ? ` (${String(studentBoard).slice(0, 50)})` : ""
      }. ${langInstruction} Each question MUST have exactly 4 distinct options and 1 clearly correct answer index (0-3) with a concise 1-2 sentence explanation.`;

      for (const { client } of clients) {
        for (const modelName of TEXT_MODEL_CHAIN) {
          try {
            const response = await client.models.generateContent({
              model: modelName,
              contents: quizPrompt,
              config: {
                ...(modelName.includes("lite")
                  ? {}
                  : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
                responseMimeType: "application/json",
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    questions: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          question: { type: Type.STRING },
                          options: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                          correctIndex: { type: Type.INTEGER },
                          explanation: { type: Type.STRING },
                        },
                        required: [
                          "question",
                          "options",
                          "correctIndex",
                          "explanation",
                        ],
                      },
                    },
                  },
                  required: ["title", "questions"],
                },
              },
            });

            const parsed = JSON.parse(response.text || "{}");
            if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
              const sanitized = parsed.questions.map((q: any) => ({
                question: String(q.question || ""),
                options: Array.isArray(q.options)
                  ? q.options.slice(0, 4).map((o: any) => String(o))
                  : [],
                correctIndex: Math.min(
                  3,
                  Math.max(0, Number(q.correctIndex) || 0)
                ),
                explanation: String(q.explanation || ""),
              }));
              return res.json({
                title: String(parsed.title || `${cleanTopic} Practice Quiz`),
                questions: sanitized.filter((q: any) => q.options.length === 4),
              });
            }
          } catch {
            // try next model
          }
        }
      }

      res
        .status(500)
        .json({ error: "Could not generate quiz right now. Please try again." });
    } catch {
      res.status(500).json({ error: "Invalid quiz request." });
    }
  });

  // System status endpoint (never exposes secret keys)
  app.get("/api/diag", async (_req, res) => {
    const out: Record<string, any> = {};
    const short = (t: string) => String(t || "").replace(/\s+/g, " ").slice(0, 220);
    out.env = {
      GROQ_API_KEY: Boolean(cleanEnv("GROQ_API_KEY")),
      OPENROUTER_API_KEY: Boolean(cleanEnv("OPENROUTER_API_KEY")),
      GEMINI_API_KEY: Boolean(cleanEnv("GEMINI_API_KEY")),
      CLOUDFLARE_ACCOUNT_ID: Boolean((process.env.CLOUDFLARE_ACCOUNT_ID || "").trim()),
      CLOUDFLARE_API_TOKEN: Boolean(cleanEnv("CLOUDFLARE_API_TOKEN")),
    };
    for (const p of await getTextProviders()) {
      out[p.name] = { models: p.models, tests: [] as any[] };
      for (const model of p.models.slice(0, 2)) {
        try {
          const r = await fetch(p.url, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}`, ...(p.extraHeaders || {}) },
            body: JSON.stringify({ model, messages: [{ role: "user", content: "Say hi" }], max_tokens: 5 }),
            signal: AbortSignal.timeout(20000),
          });
          out[p.name].tests.push({ model, status: r.status, body: short(await r.text()) });
        } catch (e: any) {
          out[p.name].tests.push({ model, error: short(e?.message) });
        }
      }
    }
    const clients = getAvailableClients();
    if (clients.length) {
      try {
        const r: any = await clients[0].client.models.generateContent({
          model: TEXT_MODEL_CHAIN[0],
          contents: "Say hi",
        });
        out.gemini = { model: TEXT_MODEL_CHAIN[0], ok: true, text: short(r.text) };
      } catch (e: any) {
        out.gemini = { model: TEXT_MODEL_CHAIN[0], error: short(e?.message) };
      }
    }
    res.json(out);
  });

  app.get("/api/status", (_req, res) => {
    const hasKey = getAvailableClients().length > 0 || groqConfigured();
    res.json({
      status: "ready",
      primaryModel: TEXT_MODEL_CHAIN[0],
      keyConfigured: hasKey,
      features: {
        thinkHarder: true,
        latexMath: true,
        imageAnalysis: true,
        webSearch: true,
        interactiveQuiz: true,
      },
    });
  });

  // Instant conversation title endpoint
  app.post("/api/chat/title", (req, res) => {
    const { message } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.json({ title: "New chat" });
    }

    const cleanTitle =
      message
        .slice(0, 300)
        .replace(/\[create image request\]:?/i, "")
        .replace(/[*#`~>]/g, "")
        .trim()
        .split(/\s+/)
        .slice(0, 6)
        .join(" ")
        .slice(0, 44) || "New chat";

    res.json({ title: cleanTitle });
  });

  // Real Human Male & Female Neural Text-to-Speech (Supports English, Hindi, Hinglish, Roman Odia, and Odia Unicode script)
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voice = "Sol" } = req.body || {};
      const cleanText = cleanTextForSpeech(text).slice(0, 2000);

      if (!cleanText) {
        return res.status(200).json({ fallbackBrowserTts: true });
      }

      const boyVoices = [
        "Cove",
        "Ember",
        "Breeze",
        "Spruce",
        "Arbor",
        "Puck",
        "Charon",
      ];
      const isBoyVoice = boyVoices.includes(voice);
      const hasOdiaScript = /[\u0B00-\u0B7F]/.test(cleanText);
      const hasDevanagariScript = /[\u0900-\u097F]/.test(cleanText);
      const hasRomanOdiaOrHindi =
        /\b(bhai|bhala|achi|achanti|kemiti|kuha|kuhantu|kana|karuchi|chalichi|tume|toome|moo|tumara|sahajya|khabar|paribi|kariba|yaar|kya|kaise|hain|hai|acha|theek|samjhao|batao)\b/i.test(
          cleanText
        );

      // Edge Neural TTS voices: hi-IN cannot read Odia Unicode (\u0B00-\u0B7F), so skip Edge Neural when Odia Unicode is present and use Gemini 3.8 Flash Lite TTS directly.
      if (!hasOdiaScript) {
        try {
          let edgeVoiceName = "en-IN-NeerjaNeural";
          if (isBoyVoice) {
            if (hasDevanagariScript) {
              edgeVoiceName = "hi-IN-MadhurNeural";
            } else if (
              hasRomanOdiaOrHindi ||
              voice === "Cove" ||
              voice === "Puck"
            ) {
              edgeVoiceName = "en-IN-PrabhatNeural";
            } else if (voice === "Ember") {
              edgeVoiceName = "en-US-BrianNeural";
            } else if (voice === "Breeze") {
              edgeVoiceName = "en-US-GuyNeural";
            } else if (voice === "Spruce" || voice === "Charon") {
              edgeVoiceName = "en-US-AndrewNeural";
            } else {
              edgeVoiceName = "en-GB-RyanNeural";
            }
          } else {
            if (hasDevanagariScript) {
              edgeVoiceName = "hi-IN-SwaraNeural";
            } else if (
              hasRomanOdiaOrHindi ||
              voice === "Sol" ||
              voice === "Kore"
            ) {
              edgeVoiceName = "en-IN-NeerjaNeural";
            } else if (voice === "Juniper" || voice === "Zephyr") {
              edgeVoiceName = "en-US-AriaNeural";
            } else if (voice === "Vale" || voice === "Aoede") {
              edgeVoiceName = "en-US-JennyNeural";
            } else {
              edgeVoiceName = "en-US-AvaNeural";
            }
          }

          const edgeInputText = hasRomanOdiaOrHindi
            ? applyOdiaPhoneticsForEnglishTts(cleanText)
            : cleanText;

          const edgeTts = new MsEdgeTTS();
          await edgeTts.setMetadata(
            edgeVoiceName,
            OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
          );
          const { audioStream } = edgeTts.toStream(edgeInputText);
          const mp3Chunks: Buffer[] = [];

          await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(
              () => reject(new Error("EDGE_TTS_TIMEOUT")),
              4500
            );
            audioStream.on("data", (chunk: Buffer) => {
              mp3Chunks.push(Buffer.from(chunk));
            });
            audioStream.on("end", () => {
              clearTimeout(timer);
              resolve();
            });
            audioStream.on("close", () => {
              clearTimeout(timer);
              resolve();
            });
            audioStream.on("error", (err: any) => {
              clearTimeout(timer);
              reject(err);
            });
          });

          if (mp3Chunks.length > 0) {
            const fullMp3 = Buffer.concat(mp3Chunks);
            if (fullMp3.length > 200) {
              return res.json({
                audioBase64: fullMp3.toString("base64"),
                mimeType: "audio/mpeg",
                source: "edge-neural",
              });
            }
          }
        } catch {
          // Fall through cleanly to Gemini 3.8 Flash Lite TTS below
        }
      }

      // Gemini Native Neural TTS (primary for Odia Unicode script & resilient backup for all languages)
      const geminiVoiceMap: Record<string, string> = {
        Sol: "Kore",
        Juniper: "Zephyr",
        Vale: "Aoede",
        Maple: "Kore",
        Cove: "Puck",
        Ember: "Puck",
        Breeze: "Puck",
        Spruce: "Charon",
        Arbor: "Charon",
      };
      const geminiVoiceName =
        geminiVoiceMap[voice] || (isBoyVoice ? "Puck" : "Kore");

      const clients = getAvailableClients();
      const primaryClient = clients[0]?.client;
      const primaryModel = cachedTtsRoute?.modelName || TTS_MODEL_CHAIN[0];
      const speechStyle = isBoyVoice
        ? "Warm, calm, clear Indian student tutor male voice"
        : "Warm, natural, clear Indian student tutor female voice";

      if (primaryClient) {
        try {
          const runGeminiTts = async (withSpeechMetadata: boolean) => {
            const part: any = withSpeechMetadata
              ? {
                  text: cleanText,
                  speechMetadata: { style: speechStyle },
                }
              : { text: cleanText };

            const geminiPromise = primaryClient.models.generateContent({
              model: primaryModel,
              contents: [{ role: "user", parts: [part] }],
              config: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: geminiVoiceName },
                  },
                },
              },
            });

            const timeoutPromise = new Promise<null>((_, reject) =>
              setTimeout(() => reject(new Error("TTS_TIMEOUT")), 10000)
            );

            return Promise.race([geminiPromise, timeoutPromise]);
          };

          let response: any;
          try {
            response = await runGeminiTts(true);
          } catch {
            response = await runGeminiTts(false);
          }

          const inlineData =
            response?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          const base64Audio = inlineData?.data;

          if (base64Audio) {
            cachedTtsRoute = { keyId: "env-key", modelName: primaryModel };
            const rawBuffer = Buffer.from(base64Audio, "base64");
            if (
              rawBuffer.length > 44 &&
              rawBuffer.subarray(0, 4).toString("ascii") === "RIFF"
            ) {
              return res.json({
                audioBase64: rawBuffer.toString("base64"),
                mimeType: "audio/wav",
                source: "gemini-native",
              });
            }

            const evenLength = rawBuffer.length - (rawBuffer.length % 2);
            const pcmBuffer = Buffer.from(rawBuffer.subarray(0, evenLength));
            const totalSamples = pcmBuffer.length / 2;

            const fadeInSamples = Math.min(360, Math.floor(totalSamples / 4));
            const fadeOutSamples = Math.min(720, Math.floor(totalSamples / 4));

            for (let i = 0; i < fadeInSamples; i++) {
              const sample = pcmBuffer.readInt16LE(i * 2);
              const scaled = Math.round(sample * (i / fadeInSamples));
              pcmBuffer.writeInt16LE(scaled, i * 2);
            }

            for (let i = 0; i < fadeOutSamples; i++) {
              const sampleIdx = totalSamples - 1 - i;
              if (sampleIdx >= 0) {
                const sample = pcmBuffer.readInt16LE(sampleIdx * 2);
                const scaled = Math.round(sample * (i / fadeOutSamples));
                pcmBuffer.writeInt16LE(scaled, sampleIdx * 2);
              }
            }

            const sampleRate = 24000;
            const numChannels = 1;
            const bitsPerSample = 16;
            const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
            const blockAlign = (numChannels * bitsPerSample) / 8;
            const dataSize = pcmBuffer.length;
            const wavHeader = Buffer.alloc(44);

            wavHeader.write("RIFF", 0);
            wavHeader.writeUInt32LE(36 + dataSize, 4);
            wavHeader.write("WAVE", 8);
            wavHeader.write("fmt ", 12);
            wavHeader.writeUInt32LE(16, 16);
            wavHeader.writeUInt16LE(1, 20);
            wavHeader.writeUInt16LE(numChannels, 22);
            wavHeader.writeUInt32LE(sampleRate, 24);
            wavHeader.writeUInt32LE(byteRate, 28);
            wavHeader.writeUInt16LE(blockAlign, 32);
            wavHeader.writeUInt16LE(bitsPerSample, 34);
            wavHeader.write("data", 36);
            wavHeader.writeUInt32LE(dataSize, 40);

            const wavBuffer = Buffer.concat([wavHeader, pcmBuffer]);
            return res.json({
              audioBase64: wavBuffer.toString("base64"),
              mimeType: "audio/wav",
              source: "gemini-native",
            });
          }
        } catch {
          // Proceed to fallback below
        }
      }

      res.status(200).json({ fallbackBrowserTts: true });
    } catch {
      res.status(200).json({ fallbackBrowserTts: true });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StudyMate Server running on http://localhost:${PORT}`);
  });
}

startServer();
