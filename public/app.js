import { missions } from "./missions.js";

const OWN = {
  id: null,
  title: "Bring your own prompt",
  brief: "Paste one you've been using, or write a new one for something you need today.",
  starter: "",
};
const exercises = [...missions, OWN];

const CHECK_NAMES = {
  task: "What to do",
  who: "Who it's for",
  details: "Details",
  format: "How the answer should look",
};
const LEVELS = ["missing", "vague", "clear"];

const $ = (id) => document.getElementById(id);
const work = new Map(exercises.map((e) => [e, { draft: e.starter, tries: [], open: 0 }]));
let current = exercises[0];
let busy = false;

// Everything goes in as text, never as HTML, because it comes from people and AI.
function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function button(label, pressed, onClick) {
  const node = el("button", "", label);
  node.type = "button";
  node.setAttribute("aria-pressed", pressed);
  node.addEventListener("click", onClick);
  return node;
}

function markedPrompt({ prompt, marking }) {
  const box = el("p", "ruled marked");
  let position = 0;
  marking.notes.forEach((note, i) => {
    const words = el("mark", note.good ? "good" : "fix", prompt.slice(note.start, note.end));
    box.append(prompt.slice(position, note.start), words, el("sup", "", String(i + 1)));
    position = note.end;
  });
  box.append(prompt.slice(position));
  return box;
}

function checkList(marking) {
  const list = el("dl", "checks");
  for (const [key, name] of Object.entries(CHECK_NAMES)) {
    const level = marking.checks[key];
    list.append(el("div", "", el("dt", "", name), el("dd", `level-${level}`, LEVELS[level])));
  }
  return list;
}

function renderResult(state) {
  const result = $("result");
  const attempt = state.tries[state.open];
  $("tries").replaceChildren(
    ...state.tries.map((_, i) =>
      button(`Try ${i + 1}`, i === state.open, () => {
        state.open = i;
        render();
      }),
    ),
  );

  if (!attempt) {
    result.replaceChildren(
      el("p", "empty", "Try the prompt on the left, even if it's bad. You'll get it back marked, with the answer it earned."),
    );
    return;
  }

  const { marking } = attempt;
  const score = el("p", "score", el("strong", "", String(marking.score)), ` out of ${marking.outOf}`);
  const comments = el("ol", "comments", ...marking.notes.map((n) => el("li", "", n.comment)));

  const coach = el("div", "coach");
  if (marking.question) coach.append(el("p", "", marking.question));
  if (marking.tip) coach.append(el("p", "", `Remember: ${marking.tip}`));

  result.replaceChildren(
    score,
    markedPrompt(attempt),
    comments,
    coach,
    checkList(marking),
    el("h3", "", "What this prompt got you"),
    el("p", "reply", attempt.reply),
  );

  // You have to try twice before you can see an answer.
  if (state.tries.length > 1 && marking.example) {
    result.append(
      el("details", "", el("summary", "", "Show one way to write it"), el("p", "", marking.example)),
    );
  }
}

function renderCompare(state) {
  $("compare").hidden = state.tries.length < 2;
  if (state.tries.length < 2) return;
  const last = state.tries.length - 1;
  $("compare-body").replaceChildren(
    ...[0, last].map((i) => {
      const { prompt, reply, marking } = state.tries[i];
      return el(
        "article",
        "",
        el("h3", "", `Try ${i + 1}: ${marking.score} out of ${marking.outOf}`),
        el("p", "asked", prompt),
        el("p", "reply", reply),
      );
    }),
  );
}

function render() {
  const state = work.get(current);
  $("nav").replaceChildren(
    ...exercises.map((exercise, i) =>
      button(exercise === OWN ? "My own prompt" : `Mission ${i + 1}`, exercise === current, () => {
        if (busy) return;
        current = exercise;
        $("error").hidden = true;
        render();
      }),
    ),
  );
  $("title").textContent = current.title;
  $("brief").textContent = current.brief;
  $("prompt").value = state.draft;
  renderResult(state);
  renderCompare(state);
}

function setBusy(value) {
  busy = value;
  $("submit").disabled = value;
  $("submit").textContent = value ? "Marking it…" : "Try this prompt";
  $("prompt").readOnly = value;
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}

$("prompt").addEventListener("input", (event) => {
  work.get(current).draft = event.target.value;
});

$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const state = work.get(current);
  const prompt = state.draft.trim();
  $("error").hidden = true;
  if (!prompt) return showError("Write a prompt first.");

  setBusy(true);
  try {
    const response = await fetch("/api/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, missionId: current.id }),
    });
    const data = await response.json();
    if (!response.ok) return showError(data.error);
    $("sample").hidden = !data.sample;
    state.tries.push({ prompt, reply: data.reply, marking: data.marking });
    state.open = state.tries.length - 1;
    render();
    $("result-title").focus();
  } catch {
    showError("Couldn't connect. Check your internet, then try again.");
  } finally {
    setBusy(false);
  }
});

render();
