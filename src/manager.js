import { loadJobs, saveJobs, loadDLQ, saveDLQ } from "./jobs.js";
import { nowISO } from "./util.js";

export async function enqueueJob(job) {
  const jobs = await loadJobs();
  job.state = "pending";
  job.attempts = 0;
  job.created_at = nowISO();
  job.updated_at = nowISO();
  jobs.push(job);
  await saveJobs(jobs);
}

export async function listJobs(state) {
  const jobs = await loadJobs();
  return state ? jobs.filter((j) => j.state === state) : jobs;
}

export async function updateJob(job) {
  const jobs = await loadJobs();
  const idx = jobs.findIndex((j) => j.id === job.id);
  if (idx !== -1) {
    jobs[idx] = job;
    await saveJobs(jobs);
  }
}

export async function deleteJob(id) {
  const jobs = await loadJobs();
  await saveJobs(jobs.filter((j) => j.id !== id));
}

export async function moveToDLQ(job, reason) {
  const dlq = await loadDLQ();
  dlq.push({ ...job, reason, moved_at: nowISO() });
  await saveDLQ(dlq);
  await deleteJob(job.id);
}
