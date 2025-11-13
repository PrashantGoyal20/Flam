import fs from "fs";
import path from "path";

export function logJobOutput(jobId, message) {
  const logDir = path.resolve("logs");
  if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);
  const logFile = path.join(logDir, `job-${jobId}.log`);
  fs.appendFileSync(logFile, message + "\n");
}
