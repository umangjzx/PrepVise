const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-4o-mini";
const TIMEOUT_MS = 20000;

function extractJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("AI response did not contain JSON");
    return JSON.parse(match[0]);
  }
}

// Calls an LLM reachable through OpenRouter (https://openrouter.ai — a single
// API that routes to many providers/models) and parses a JSON object out of
// the reply. Throws with a `.code` on any failure so callers can map it to a
// clean, specific error for the client instead of leaking provider internals.
async function callOpenRouterJSON({ system, user }) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    const err = new Error("AI features are not configured on this server");
    err.code = "AI_NOT_CONFIGURED";
    throw err;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response;
  try {
    response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://prepwise.local",
        "X-Title": "PrepWise",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        temperature: 0,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
    });
  } catch (err) {
    const wrapped = new Error(err.name === "AbortError" ? "AI request timed out" : "AI request failed");
    wrapped.code = "AI_REQUEST_FAILED";
    throw wrapped;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const err = new Error(`AI provider returned ${response.status}`);
    err.code = response.status === 401 ? "AI_UNAUTHORIZED" : "AI_PROVIDER_ERROR";
    throw err;
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    const err = new Error("AI returned an empty response");
    err.code = "AI_EMPTY_RESPONSE";
    throw err;
  }

  try {
    return extractJson(content);
  } catch {
    const err = new Error("AI returned an unparseable response");
    err.code = "AI_BAD_RESPONSE";
    throw err;
  }
}

function buildGradingPrompt({ question, modelAnswer, userAnswer }) {
  return [
    "You are grading a candidate's answer to an interview practice question.",
    "Judge it against the reference answer for substance, not exact wording — partial correct reasoning with a wrong conclusion should be marked incorrect.",
    "",
    `Question: ${question}`,
    `Reference answer: ${modelAnswer}`,
    `Candidate's answer: ${userAnswer}`,
    "",
    "Respond with ONLY a JSON object, no markdown fences, no extra text, in exactly this shape:",
    '{"isCorrect": true or false, "feedback": "2-3 sentences of specific, constructive feedback aimed directly at the candidate"}',
  ].join("\n");
}

async function gradeSubjectiveAnswer({ question, modelAnswer, userAnswer }) {
  const parsed = await callOpenRouterJSON({
    system: "You are a strict but fair interview-answer grader. You always respond with a single valid JSON object and nothing else.",
    user: buildGradingPrompt({ question, modelAnswer, userAnswer }),
  });

  if (typeof parsed.isCorrect !== "boolean" || typeof parsed.feedback !== "string" || !parsed.feedback.trim()) {
    const err = new Error("AI grading response was missing required fields");
    err.code = "AI_BAD_RESPONSE";
    throw err;
  }

  return { isCorrect: parsed.isCorrect, feedback: parsed.feedback.trim().slice(0, 1500) };
}

function buildExplainPrompt({ title, type, options, correctOptionIndex, modelAnswer, explanation, userAnswer }) {
  const lines = [
    "You are an interview coach helping a candidate understand a practice question they just saw.",
    `Question (${type}): ${title}`,
  ];
  if (type === "mcq") {
    lines.push(`Options: ${options.map((o, i) => `${i}) ${o}`).join(" | ")}`);
    lines.push(`Correct option: ${correctOptionIndex}) ${options[correctOptionIndex]}`);
    if (userAnswer !== undefined && userAnswer !== null && userAnswer !== "") {
      lines.push(`Candidate selected: ${userAnswer}) ${options[Number(userAnswer)] ?? "(no answer)"}`);
    }
  } else {
    lines.push(`Reference answer: ${modelAnswer}`);
    if (userAnswer) lines.push(`Candidate's answer: ${userAnswer}`);
  }
  if (explanation) lines.push(`Existing brief explanation on file: ${explanation}`);
  lines.push(
    "",
    "Write a clear, encouraging explanation of why the correct answer is right" +
      (userAnswer !== undefined && userAnswer !== null && userAnswer !== "" ? ", and specifically why the candidate's choice was wrong" : "") +
      ". Ground it only in the information given above — do not invent facts, statistics, or claims about real companies.",
    "Respond with ONLY a JSON object, no markdown fences, no extra text, in exactly this shape:",
    '{"explanation": "3-5 sentences, written directly to the candidate"}'
  );
  return lines.join("\n");
}

async function explainQuestion({ title, type, options, correctOptionIndex, modelAnswer, explanation, userAnswer }) {
  const parsed = await callOpenRouterJSON({
    system: "You are a knowledgeable, encouraging interview coach. You always respond with a single valid JSON object and nothing else, and you never fabricate facts.",
    user: buildExplainPrompt({ title, type, options, correctOptionIndex, modelAnswer, explanation, userAnswer }),
  });

  if (typeof parsed.explanation !== "string" || !parsed.explanation.trim()) {
    const err = new Error("AI explanation response was missing required fields");
    err.code = "AI_BAD_RESPONSE";
    throw err;
  }

  return { explanation: parsed.explanation.trim().slice(0, 1800) };
}

module.exports = { gradeSubjectiveAnswer, explainQuestion, callOpenRouterJSON };
