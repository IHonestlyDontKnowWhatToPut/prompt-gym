// The AI decides how clear each part of a prompt is. This file does the rest:
// it adds up the marks and throws away anything the AI made up.

export const CHECKS = ["task", "who", "details", "format"];
export const FULL_MARKS = CHECKS.length * 2;

const text = (value, max) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export function cleanMarking(raw, prompt) {
  if (!raw || typeof raw !== "object") throw new Error("Marking was not an object");

  const checks = {};
  for (const name of CHECKS) {
    const level = Number(raw.checks?.[name]);
    if (![0, 1, 2].includes(level)) throw new Error(`Bad mark for "${name}"`);
    checks[name] = level;
  }

  // A note only counts if it quotes words the student really wrote,
  // and two notes can't sit on top of the same words.
  const notes = [];
  for (const note of Array.isArray(raw.notes) ? raw.notes : []) {
    const quote = text(note?.quote, 300);
    const comment = text(note?.comment, 240);
    const start = quote ? prompt.indexOf(quote) : -1;
    if (start === -1 || !comment) continue;
    const end = start + quote.length;
    if (notes.some((n) => start < n.end && end > n.start)) continue;
    notes.push({ start, end, comment, good: note.good === true });
    if (notes.length === 3) break;
  }
  notes.sort((a, b) => a.start - b.start);

  return {
    checks,
    score: CHECKS.reduce((sum, name) => sum + checks[name], 0),
    outOf: FULL_MARKS,
    notes,
    tip: text(raw.tip, 240),
    question: text(raw.question, 240),
    example: text(raw.example, 800),
  };
}
