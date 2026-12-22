import test from "node:test";
import assert from "node:assert/strict";
import { cleanMarking } from "../lib/marking.js";
import { POST } from "../api/practice.js";

const checks = { task: 2, who: 0, details: 1, format: 2 };
const send = (body) => POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) }));

test("adds up the marks itself", () => {
  const result = cleanMarking({ checks, score: 99 }, "quiz me");
  assert.equal(result.score, 5);
  assert.equal(result.outOf, 8);
});

test("drops quotes the student never wrote, and overlapping ones", () => {
  const notes = [
    { quote: "quiz me", good: true, comment: "Clear." },
    { quote: "me on", good: false, comment: "Overlaps." },
    { quote: "banana", good: false, comment: "Invented." },
  ];
  assert.equal(cleanMarking({ checks, notes }, "quiz me on cells").notes.length, 1);
});

test("rejects marks outside 0 to 2", () => {
  assert.throws(() => cleanMarking({ checks: { ...checks, who: 7 } }, "hi"));
});

test("rejects empty prompts, long prompts and unknown missions", async () => {
  assert.equal((await send({ prompt: "  " })).status, 400);
  assert.equal((await send({ prompt: "a".repeat(1201) })).status, 400);
  assert.equal((await send({ prompt: "hi", missionId: "nope" })).status, 404);
});

test("runs both AI calls and returns one marked result", async (t) => {
  process.env.GEMINI_API_KEY = "fake";
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    const body = JSON.parse(options.body);
    calls.push(body);
    const text = body.generationConfig.responseSchema
      ? JSON.stringify({ checks, notes: [], tip: "t", question: "q", example: "e" })
      : "An answer";
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
  });
  const data = await (await send({ prompt: "quiz me", missionId: "revise" })).json();
  assert.equal(calls.length, 2);
  assert.equal(data.reply, "An answer");
  assert.equal(data.marking.score, 5);
});

test("explains when the free limit is reached", async (t) => {
  process.env.GEMINI_API_KEY = "fake";
  t.mock.method(globalThis, "fetch", async () => new Response("", { status: 429 }));
  const response = await send({ prompt: "quiz me" });
  assert.equal(response.status, 429);
  assert.match((await response.json()).error, /free AI limit/);
});
