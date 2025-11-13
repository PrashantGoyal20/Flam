import express from "express";
import { loadJobs, loadDLQ } from "./jobs.js";
import { showMetrics } from "./metric.js";
import path from "path";
import fs from "fs";

const app = express();
const PORT = 4000;

app.use(express.static(path.resolve("public")));

app.get("/api/jobs", async (_, res) => {
  const jobs = await loadJobs();
  res.json(jobs);
});

app.get("/api/metrics", (_, res) => {
  res.json(showMetrics(true));
});

app.get("/api/dlq", async (_, res) => {
  const dlq = await loadDLQ();
  res.json(dlq);
});

app.get("/", (_, res) => {
  const htmlPath = path.join(process.cwd(), "public", "index.html");
  res.sendFile(htmlPath);
});

export function startDashboard() {
  if (!fs.existsSync("public")) fs.mkdirSync("public");
  app.listen(PORT, () =>
    console.log(`🌍 Dashboard running at http://localhost:${PORT}`)
  );
}
