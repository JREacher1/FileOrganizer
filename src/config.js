
import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_CONFIG } from "./extensions.js";

function validateConfig(config) {
  if (
    !config ||
    typeof config !== "object" ||
    !config.categories ||
    typeof config.categories !== "object" ||
    Array.isArray(config.categories)
  ) {
    throw new Error("Invalid configuration: categories must be an object.");
  }

  const categories = {};
  const usedExtensions = new Set();

  for (const [name, extensions] of Object.entries(config.categories)) {
    if (
      !name.trim() ||
      name === "." ||
      name === ".." ||
      /[/\\]/.test(name) ||
      !Array.isArray(extensions)
    ) {
      throw new Error(`Invalid category: ${name}`);
    }

    categories[name] = [];

    for (const extension of extensions) {
      if (
        typeof extension !== "string" ||
        !/^\.[a-z0-9][a-z0-9._+-]*$/i.test(extension)
      ) {
        throw new Error(`Invalid extension: ${extension}`);
      }

      const normalized = extension.toLowerCase();

      if (usedExtensions.has(normalized)) {
        throw new Error(`Duplicate extension: ${normalized}`);
      }

      usedExtensions.add(normalized);
      categories[name].push(normalized);
    }
  }

  const defaultCategory = config.defaultCategory ?? null;

  if (
    defaultCategory !== null &&
    !Object.hasOwn(categories, defaultCategory)
  ) {
    throw new Error(
      `Unknown default category: ${defaultCategory}`
    );
  }

  return { categories, defaultCategory };
}

export async function loadConfig(configPath, cwd = process.cwd()) {
  let selectedPath = configPath
    ? path.resolve(cwd, configPath)
    : path.join(cwd, "organizer.config.json");

  try {
    const content = await fs.readFile(selectedPath, "utf8");
    const parsed = JSON.parse(content);

    return validateConfig(parsed);
  } catch (error) {
    if (
      !configPath &&
      error.code === "ENOENT"
    ) {
      return validateConfig(DEFAULT_CONFIG);
    }

    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in ${selectedPath}`);
    }

    throw error;
  }
}
