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

async function safeWrite(file, data) {
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);
}

export async function loadJobs() {
  try {
    const content = await fs.readFile(JOB_FILE, "utf8");
    return JSON.parse(content);
  } catch (err) {
    if (err.code === "ENOENT") {
      await fs.writeFile(JOB_FILE, "[]");
      return [];
    }

    if (err instanceof SyntaxError) {
      console.warn("⚠️ jobs.json corrupted — attempting repair...");

      const raw = await fs.readFile(JOB_FILE, "utf8");
      const fixed = raw.replace(/[^\[\]{}:,0-9a-zA-Z"'\s._-]/g, "").trim();
      if (!fixed.startsWith("[")) {
        await fs.writeFile(JOB_FILE, "[]");
        return [];
      }

      try {
        const data = JSON.parse(fixed);
        await safeWrite(JOB_FILE, data);
        return data;
      } catch {
        console.error(" Unable to repair file. Resetting queue...");
        await fs.writeFile(JOB_FILE, "[]");
        return [];
      }
    }

    throw err;
  }
}

export async function saveJobs(data) {
  await safeWrite(JOB_FILE, data);
}


export async function loadDLQ() {
  await ensureFiles();
  return JSON.parse(await fs.readFile(DLQ_FILE, "utf8"));
}

export async function saveDLQ(data) {
  await fs.writeFile(DLQ_FILE, JSON.stringify(data, null, 2));
}
