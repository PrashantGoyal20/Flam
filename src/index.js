#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import { v4 as uuidv4 } from "uuid";
import { enqueueJob, listJobs } from "./manager.js";
import { startWorkers, stopWorkers } from "./worker.js";
import { loadDLQ } from "./jobs.js";
import { loadConfig, saveConfig } from "./config.js";
import { showMetrics } from "./metric.js";
import { startDashboard } from "./dashboard.js";

const program = new Command();

program
  .name("queuectl")
  .description("CLI-based background job queue system with DLQ, retry, and scheduling")
  .version("2.0.0");

program
  .command("enqueue")
  .argument("<command>", "Shell command")
  .option("--run-at <time>", "Schedule execution time (ISO format)")
  .option("--priority <num>", "Job priority", "1")
  .description("Add a job to the queue")
  .action(async (cmd, opts) => {
    const job = {
      id: uuidv4(),
      command: cmd,
      run_at: opts.runAt || null,
      priority: parseInt(opts.priority),
      max_retries: (await loadConfig()).maxRetries
    };
    await enqueueJob(job);
    console.log(chalk.green(`Job enqueued: ${job.id}`));
  });

const worker = program
  .command("worker")
  .description("Manage worker processes");

worker
  .command("start")
  .option("--count <n>", "Number of workers", "1")
  .description("Start one or more workers")
  .action(async (opts) => {
    await startWorkers(Number(opts.count));
  });

worker
  .command("stop")
  .description("Stop running workers gracefully")
  .action(() => {
    stopWorkers();
  });

process.on("SIGINT", async () => {
  console.log("\n Caught Ctrl+C — stopping workers gracefully...");
  stopWorkers();
  process.exit(0);
});  

const dlq = program
  .command("dlq")
  .description("Manage the Dead Letter Queue (failed jobs)");

dlq
  .command("list")
  .description("List all jobs in the DLQ")
  .action(async () => {
    const { loadDLQ } = await import("./jobs.js");
    const dlqJobs = await loadDLQ();

    if (dlqJobs.length === 0) {
      console.log("DLQ is empty");
    } else {
      console.table(dlqJobs.map(j => ({
        id: j.id,
        reason: j.reason || "unknown",
        moved_at: j.moved_at,
        command: j.command
      })));
    }
  });

dlq
  .command("retry <jobId>")
  .description("Retry a specific job from the DLQ")
  .action(async (jobId) => {
    const { loadDLQ, saveDLQ, loadJobs, saveJobs } = await import("./jobs.js");
    const dlqJobs = await loadDLQ();
    const jobs = await loadJobs();

    const jobIndex = dlqJobs.findIndex(j => j.id === jobId);
    if (jobIndex === -1) {
      console.log(` No job with id ${jobId} found in DLQ.`);
      return;
    }

    const job = dlqJobs[jobIndex];
    job.state = "pending";
    job.attempts = 0;
    job.reason = null;
    job.updated_at = new Date().toISOString();

    jobs.push(job);
    dlqJobs.splice(jobIndex, 1);

    await saveJobs(jobs);
    await saveDLQ(dlqJobs);

    console.log(` Job ${jobId} moved back to queue for retry.`);
  });

program
  .command("list")
  .description("List all jobs in the queue (use --state to filter)")
  .option("--state <state>", "Filter by state: pending, completed, failed, processing")
  .action(async (opts) => {
    const { loadJobs } = await import("./jobs.js");
    const jobs = await loadJobs();

    let filtered = jobs;
    if (opts.state) {
      filtered = jobs.filter(j => j.state === opts.state);
    }

    if (filtered.length === 0) {
      console.log("No jobs found.");
      return;
    }

    console.table(
      filtered.map(j => ({
        id: j.id,
        command: j.command,
        state: j.state,
        created_at: j.created_at,
        updated_at: j.updated_at,
      }))
    );
  });
  

program
  .command("dashboard")
  .description("Launch web dashboard for monitoring")
  .action(async () => {
    startDashboard();
  });  

const config = program
  .command("config")
  .description("Manage configuration values");

config
  .command("set <key> <value>")
  .description("Set a configuration value")
  .action(async (key, value) => {
    const cfg = await loadConfig();
    cfg[key] = isNaN(value) ? value : Number(value);
    await saveConfig(cfg);
    console.log(` Updated ${key} = ${value}`);
  });


program
  .command("status")
  .description("Show overall queue status and metrics")
  .action(async () => {
    const { loadJobs, loadDLQ } = await import("./jobs.js");
    const { showMetrics } = await import("./metric.js");

    const jobs = await loadJobs();
    const dlq = await loadDLQ();

    const total = jobs.length;
    const completed = jobs.filter(j => j.state === "completed").length;
    const failed = jobs.filter(j => j.state === "failed").length;
    const pending = jobs.filter(j => j.state === "pending").length;
    const processing = jobs.filter(j => j.state === "processing").length;

    console.log(" Queue Summary:");
    console.table({
      Total: total,
      Completed: completed,
      Failed: failed,
      Pending: pending,
      Processing: processing,
      DLQ: dlq.length,
    });

    console.log("\n Metrics:");
    showMetrics();
  });

config
  .command("show")
  .description("Show current configuration")
  .action(async () => {
    const cfg = await loadConfig();
    console.table(cfg);
  });

program
  .command("metrics")
  .action(() => showMetrics());

program.parse(process.argv);
