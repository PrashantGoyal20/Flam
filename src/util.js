export const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

export function nowISO() {
  return new Date().toISOString();
}

export function shouldRunNow(job) {
  if (!job.run_at) return true;
  return new Date(job.run_at) <= new Date();
}
