const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// An error whose message is safe to show to the student.
export class FriendlyError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function askGemini({ system, prompt, schema }) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!key) {
    throw new FriendlyError("No Gemini key is set up yet. Add GEMINI_API_KEY and restart the app.", 500);
  }

  const generationConfig = { maxOutputTokens: 4096 };
  if (schema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = schema;
  }

  let response;
  try {
    response = await fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.error("Gemini request failed:", error.name);
    throw new FriendlyError("The AI took too long to answer. Your prompt is still here, so try again.", 504);
  }

  if (response.status === 429) {
    throw new FriendlyError("The free AI limit has been reached. Wait a minute, then try again.", 429);
  }
  if (!response.ok) {
    console.error("Gemini error", response.status, (await response.text()).slice(0, 500));
    throw new FriendlyError("The AI couldn't be reached. Your prompt is still here, so try again.", 502);
  }

  const data = await response.json();
  const answer = (data.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();
  if (!answer) {
    throw new FriendlyError("The AI wouldn't answer that one. Change the prompt and try again.", 422);
  }
  return answer;
}
