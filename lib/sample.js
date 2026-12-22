// Pre-written replies for working on the design without a key or internet.
// Only used by `npm run sample`. The page shows a notice while this is on.
import { cleanMarking } from "./marking.js";

export function sampleRun(prompt) {
  const find = (pattern) => prompt.match(pattern)?.[0];
  const who = find(/(first|second|third|final)[- ]year[\w ]*student|beginner/i);
  const topic = find(/osmosis|supply and demand|recursion/i);
  const format = find(/\d+ questions|one at a time|table|bullet points/i);
  const opening = prompt.split(/\s+/).slice(0, 3).join(" ");

  const notes = [];
  if (who) notes.push({ quote: who, good: true, comment: "Good. Now it knows what level to aim for." });
  if (topic) notes.push({ quote: topic, good: true, comment: "One exact topic. Much easier to help with." });
  if (format) notes.push({ quote: format, good: true, comment: "You chose how the answer should look." });
  if (!notes.length) notes.push({ quote: opening, good: false, comment: "Study what? It has to guess, so it stays general." });

  const marking = cleanMarking(
    {
      checks: { task: format ? 2 : 1, who: who ? 2 : 0, details: topic ? 2 : 0, format: format ? 2 : 0 },
      notes,
      tip: "Say who you are, what you need, and how you want it.",
      question: topic ? "What part of it confuses you most?" : "Which topic is it, and do you want notes or a quiz?",
      example: "I'm a first-year biology student. Quiz me on osmosis with 5 questions, one at a time. Explain each answer I get wrong.",
    },
    prompt,
  );

  const reply = topic
    ? "Let's start.\n\nQuestion 1 of 5\nA plant cell is placed in very salty water. Which way does the water move, and what happens to the cell?\n\nSend me your answer and I'll check it before we go on."
    : "Here are some study tips:\n\n- Make a schedule and stick to it\n- Find a quiet place to work\n- Take regular breaks\n- Review your notes often\n- Get enough sleep\n\nStay positive and good luck!";

  return { reply, marking, sample: true };
}
