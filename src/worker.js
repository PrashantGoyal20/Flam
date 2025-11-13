import { spawn } from "child_process";
import chalk from "chalk";
import { loadConfig } from "./config.js";
import { loadJobs, saveJobs } from "./jobs.js";
import { updateJob, moveToDLQ } from "./manager.js";
import { sleep, shouldRunNow } from "./util.js";
import { logJobOutput } from "./logging.js";
import { recordMetric } from "./metric.js";

let stopFlag = false;

export async function startWorkers(count = 1) {
  stopFlag = false;
  console.log(chalk.cyan(`🚀 Starting ${count} worker(s)...`));
  for (let i = 0; i < count; i++) runWorker(i + 1);
}

async function runWorker(id) {
  while (!stopFlag) {
    const jobs = await loadJobs();
    const pending = jobs.find((j) => j.state === "pending" && shouldRunNow(j));

    if (!pending) {
      await sleep(1000);
      continue;
    }

    const config = await loadConfig();
    pending.state = "processing";
    await updateJob(pending);

    console.log(chalk.yellow(`⚙️ Worker ${id} running job ${pending.id}: ${pending.command}`));

    const start = Date.now();
    const child = spawn(pending.command, { shell: true });

    let output = "";

    const timeout = setTimeout(() => {
      console.log(chalk.red(`⏱ Job ${pending.id} timed out.`));
      child.kill();
    }, config.jobTimeout * 1000);

    child.stdout.on("data", (data) => (output += data));
    child.stderr.on("data", (data) => (output += data));

    await new Promise((resolve) => child.on("close", resolve));
    clearTimeout(timeout);

    logJobOutput(pending.id, output);

    const duration = (Date.now() - start) / 1000;
    const success = child.exitCode === 0;
    if (success) {
      pending.state = "completed";
      recordMetric("success", duration);
    } else {
      recordMetric("failed", duration);
      pending.attempts++;
      if (pending.attempts >= config.maxRetries) {
        await moveToDLQ(pending, "Max retries reached");
      } else {
        const delay = config.baseDelay ** pending.attempts;
        console.log(chalk.magenta(`🔁 Retrying job ${pending.id} in ${delay}s...`));
        pending.state = "failed";
        await updateJob(pending);
        await sleep(delay * 1000);
        pending.state = "pending";
      }
    }
    pending.updated_at = new Date().toISOString();
    await updateJob(pending);
  }
}

export function stopWorkers() {
  console.log(chalk.red("🛑 Stopping workers gracefully..."));
  stopFlag = true;
}
