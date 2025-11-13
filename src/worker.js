import { spawn } from "child_process";
import chalk from "chalk";
import { sleep } from "./util.js";
import { initJobCache, getJobs, updateJob } from "./jobCache.js";
import { EventEmitter } from "events";

export const jobEvents = new EventEmitter();

let stopFlag = false;
let lockedJobs = new Set();

export async function startWorkers(count = 1) {
  stopFlag = false;
  await initJobCache();
  console.log(`Job cache loaded with ${getJobs().length} jobs`);
  console.log(`Starting ${count} worker(s)...`);
  for (let i = 0; i < count; i++) runWorker(i + 1);
}

export function stopWorkers() {
  stopFlag = true;
  console.log("Stop signal received.");
}

async function runWorker(id) {
  console.log(chalk.green(`Worker ${id} started`));

  while (!stopFlag) {
    const jobs = getJobs();
    const job = jobs.find(j => j.state === "pending" && !lockedJobs.has(j.id));

    if (!job) {
      await Promise.race([
        new Promise(res => jobEvents.once("new-job", res)),
        sleep(500),
      ]);
      continue;
    }

    lockedJobs.add(job.id);
    job.state = "processing";
    await updateJob(job);
    console.log(chalk.yellow(`⚙️ Worker ${id} running job ${job.id}: ${job.command}`));
    console.log("DEBUG job.command:", job.command);

    const child = spawn(job.command, { shell: true });

    child.stdout.on("data", data => process.stdout.write(data.toString()));
    child.stderr.on("data", data => process.stderr.write(data.toString()));

    child.on("exit", async (code) => {
      if (code === 0) {
        job.state = "completed";
        console.log(chalk.green(`Job ${job.id} completed successfully.`));
      } else {
        job.state = "failed";
        console.log(chalk.red(`Job ${job.id} failed with code ${code}.`));
      }
      job.updated_at = new Date().toISOString();
      lockedJobs.delete(job.id);
      await updateJob(job);
    });
  }
}

