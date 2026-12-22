// Runs the app on your own machine. Vercel does this job once it's online.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env file yet. Sample mode works without one.
}
if (process.argv.includes("--sample")) process.env.SAMPLE_MODE = "1";

const { POST } = await import("./api/practice.js");
const PUBLIC = path.resolve("public");
const PORT = process.env.PORT || 3000;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/practice") {
    if (req.method !== "POST") return res.writeHead(405).end();
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const answer = await POST(
      new Request("http://localhost/api/practice", { method: "POST", body: Buffer.concat(chunks) }),
    );
    res.writeHead(answer.status, { "Content-Type": "application/json" });
    return res.end(await answer.text());
  }

  const file = path.join(PUBLIC, pathname === "/" ? "index.html" : pathname);
  if (!file.startsWith(PUBLIC + path.sep)) return res.writeHead(404).end();
  try {
    const content = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    res.end(content);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, () => {
  const mode = process.env.SAMPLE_MODE === "1" ? " (sample replies, no AI)" : "";
  console.log(`Prompt Gym is running at http://localhost:${PORT}${mode}`);
});
