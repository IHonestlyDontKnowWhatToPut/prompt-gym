import { missions } from "../public/missions.js";
import { runAndMark } from "../lib/coach.js";
import { FriendlyError } from "../lib/gemini.js";

const MAX_LENGTH = 1200;
const fail = (error, status) => Response.json({ error }, { status });

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail("That request couldn't be read.", 400);
  }

  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) return fail("Write a prompt first.", 400);
  if (prompt.length > MAX_LENGTH) return fail(`Keep your prompt under ${MAX_LENGTH} characters.`, 400);

  const mission = body.missionId ? missions.find((m) => m.id === body.missionId) : null;
  if (body.missionId && !mission) return fail("That mission doesn't exist.", 404);

  try {
    if (process.env.SAMPLE_MODE === "1") {
      const { sampleRun } = await import("../lib/sample.js");
      return Response.json(sampleRun(prompt));
    }
    return Response.json(await runAndMark(prompt, mission));
  } catch (error) {
    if (error instanceof FriendlyError) return fail(error.message, error.status);
    console.error(error);
    return fail("Something broke on our side. Try again.", 500);
  }
}
