import { loadJobs, saveJobs } from "./jobs.js";

let jobsCache = [];

export async function initJobCache() {
  jobsCache = await loadJobs();
  console.log(`Job cache loaded with ${jobsCache.length} jobs`);
}

export function getJobs() {
  return jobsCache;
}

export async function addJob(job) {
  jobsCache.push(job);
  await saveJobs(jobsCache);
}

export async function updateJob(job) {
  const index = jobsCache.findIndex(j => j.id === job.id);
  if (index !== -1) jobsCache[index] = job;
  await saveJobs(jobsCache);
}

export async function reloadJobCache() {
  jobsCache = await loadJobs();
  console.log("Job cache reloaded from disk");
}
