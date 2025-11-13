import fs from "fs/promises";
import path from "path";

const CONFIG_FILE = path.resolve("config.json");

export async function loadConfig() {
  try {
    const data = await fs.readFile(CONFIG_FILE, "utf8");
    return JSON.parse(data);
  } catch {
    const defaultConfig = {
      maxRetries: 3,
      baseDelay: 2,
      jobTimeout: 10,
      metricsEnabled: true
    };
    await fs.writeFile(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2));
    return defaultConfig;
  }
}

export async function saveConfig(cfg) {
  await fs.writeFile(CONFIG_FILE, JSON.stringify(cfg, null, 2));
}
