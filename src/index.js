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
    console.log(chalk.green(`✅ Job enqueued: ${job.id}`));
  });

program
  .command("worker:start")
  .option("--count <n>", "Number of workers", "1")
  .action(async (opts) => startWorkers(Number(opts.count)));

program
  .command("worker:stop")
  .action(() => stopWorkers());

program
  .command("list")
  .option("--state <state>", "Filter by state")
  .action(async (opts) => {
    const jobs = await listJobs(opts.state);
    console.table(jobs.map(j => ({
      id: j.id,
      cmd: j.command,
      state: j.state,
      priority: j.priority,
      run_at: j.run_at
    })));
  });

program
  .command("dlq:list")
  .action(async () => console.table(await loadDLQ()));

program
  .command("dashboard")
  .description("Launch web dashboard for monitoring")
  .action(async () => {
    startDashboard();
  });  

program
  .command("config:set")
  .argument("<key>")
  .argument("<value>")
  .action(async (k, v) => {
    const cfg = await loadConfig();
    cfg[k] = isNaN(v) ? v : Number(v);
    await saveConfig(cfg);
    console.log(chalk.green(`⚙️ ${k} = ${v}`));
  });

program
  .command("config:show")
  .action(async () => console.log(await loadConfig()));

program
  .command("metrics")
  .action(() => showMetrics());

program.parse(process.argv);
