
import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_CONFIG } from "./extensions.js";

export async function initializeConfig(directory = process.cwd()) {
  const configPath = path.join(
    directory,
    "organizer.config.json"
  );

  // Sprawdzenie, czy konfiguracja już istnieje
  try {
    await fs.access(configPath);

    throw new Error(
      "Configuration file already exists. Initialization cancelled."
    );
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  // Generowanie pliku JSON
  const configContent = JSON.stringify(
    DEFAULT_CONFIG,
    null,
    2
  );

  await fs.writeFile(
    configPath,
    configContent + "\n",
    {
      encoding: "utf8",
      flag: "wx"
    }
  );

  return configPath;
}
