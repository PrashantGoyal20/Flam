let metrics = { total: 0, success: 0, failed: 0, avgDuration: 0 };

export function recordMetric(status, duration) {
  metrics.total++;
  if (status === "success") metrics.success++;
  if (status === "failed") metrics.failed++;
  metrics.avgDuration =
    (metrics.avgDuration * (metrics.total - 1) + duration) / metrics.total;
}

export function showMetrics(returnRaw = false) {
  if (returnRaw) return metrics;
  console.table(metrics);
}
