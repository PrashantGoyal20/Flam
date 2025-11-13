import fs from "fs/promises";
import path from "path";

const JOB_FILE = path.resolve("jobs.json");
const DLQ_FILE = path.resolve("dlq.json");

async function ensureFiles() {
  for (const file of [JOB_FILE, DLQ_FILE]) {
    try {
      await fs.access(file);
    } catch {
      await fs.writeFile(file, "[]");
    }
  }
}

export async function loadJobs() {
  await ensureFiles();
  return JSON.parse(await fs.readFile(JOB_FILE, "utf8"));
}

export async function saveJobs(data) {
  await fs.writeFile(JOB_FILE, JSON.stringify(data, null, 2));
}

export async function loadDLQ() {
  await ensureFiles();
  return JSON.parse(await fs.readFile(DLQ_FILE, "utf8"));
}

export async function saveDLQ(data) {
  await fs.writeFile(DLQ_FILE, JSON.stringify(data, null, 2));
}
