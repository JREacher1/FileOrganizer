
import fs from "node:fs/promises";
import path from "node:path";
import { constants } from "node:fs";

function buildExtensionMap(categories) {
  const map = new Map();

  for (const [category, extensions] of Object.entries(categories)) {
    for (const extension of extensions) {
      map.set(extension, category);
    }
  }

  return map;
}

async function getDestination(directory, fileName, category, conflict) {
  const targetDirectory = path.join(directory, category);

  if (conflict === "skip") {
    return path.join(targetDirectory, fileName);
  }

  const parsed = path.parse(fileName);

  let counter = 1;

  while (true) {
    const candidate = path.join(
      targetDirectory,
      `${parsed.name} (${counter})${parsed.ext}`
    );

    try {
      await fs.access(candidate);
      counter++;
    } catch (error) {
      if (error.code === "ENOENT") {
        return candidate;
      }

      throw error;
    }
  }
}

async function moveWithoutOverwrite(source, destination) {
  await fs.copyFile(
    source,
    destination,
    fs.constants.COPYFILE_EXCL
  );

  try {
    await fs.unlink(source);
  } catch (error) {
    await fs.unlink(destination).catch(() => {});
    throw error;
  }
}

export async function organizeFiles({
  directory,
  config,
  dryRun = false,
  onConflict = "skip"
}) {
  if (!["skip", "rename"].includes(onConflict)) {
    throw new Error("Invalid conflict strategy.");
  }

  const absoluteDirectory = path.resolve(directory);

  const stats = await fs.stat(absoluteDirectory);

  if (!stats.isDirectory()) {
    throw new Error("The specified path is not a directory.");
  }

  const files = await fs.readdir(absoluteDirectory, {
    withFileTypes: true
  });

  const extensionMap = buildExtensionMap(config.categories);

  const results = {
    moved: [],
    skipped: [],
    errors: []
  };

  for (const file of files) {
    if (!file.isFile()) continue;

    const extension = path.extname(file.name).toLowerCase();

    const category =
      extensionMap.get(extension) ??
      config.defaultCategory;

    if (!category) {
      results.skipped.push(file.name);
      continue;
    }

    const source = path.join(absoluteDirectory, file.name);

    try {
      const targetDirectory = path.join(
        absoluteDirectory,
        category
      );

      const destination = await getDestination(
        absoluteDirectory,
        file.name,
        category,
        onConflict
      );

      if (!dryRun) {
        await fs.mkdir(targetDirectory, { recursive: true });

        await moveWithoutOverwrite(source, destination);
      }

      results.moved.push({
        file: file.name,
        category,
        destination: path.relative(
          absoluteDirectory,
          destination
        )
      });
    } catch (error) {
      if (error.code === "EEXIST") {
        results.skipped.push(file.name);
      } else {
        results.errors.push({
          file: file.name,
          error: error.message
        });
      }
    }
  }

  return results;
}
