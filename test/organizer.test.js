
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { organizeFiles } from "../src/organizer.js";

const config = {
  categories: {
    Images: [".jpg", ".png"],
    Documents: [".pdf"]
  },
  defaultCategory: null
};

async function createTempDirectory() {
  return fs.mkdtemp(
    path.join(os.tmpdir(), "file-organizer-")
  );
}

test("organizes files by extension", async (t) => {
  const directory = await createTempDirectory();

  t.after(() => fs.rm(directory, {
    recursive: true,
    force: true
  }));

  await fs.writeFile(
    path.join(directory, "photo.jpg"),
    "image"
  );

  await fs.writeFile(
    path.join(directory, "document.pdf"),
    "document"
  );

  const results = await organizeFiles({
    directory,
    config
  });

  assert.equal(results.moved.length, 2);

  assert.equal(
    await fs.readFile(
      path.join(directory, "Images", "photo.jpg"),
      "utf8"
    ),
    "image"
  );

  assert.equal(
    await fs.readFile(
      path.join(directory, "Documents", "document.pdf"),
      "utf8"
    ),
    "document"
  );
});

test("dry-run does not move files", async (t) => {
  const directory = await createTempDirectory();

  t.after(() => fs.rm(directory, {
    recursive: true,
    force: true
  }));

  await fs.writeFile(
    path.join(directory, "photo.jpg"),
    "image"
  );

  const results = await organizeFiles({
    directory,
    config,
    dryRun: true
  });

  assert.equal(results.moved.length, 1);

  await fs.access(path.join(directory, "photo.jpg"));

  await assert.rejects(
    fs.access(path.join(directory, "Images"))
  );
});

test("does not overwrite existing files", async (t) => {
  const directory = await createTempDirectory();

  t.after(() => fs.rm(directory, {
    recursive: true,
    force: true
  }));

  await fs.mkdir(path.join(directory, "Images"));

  await fs.writeFile(
    path.join(directory, "photo.jpg"),
    "new"
  );

  await fs.writeFile(
    path.join(directory, "Images", "photo.jpg"),
    "existing"
  );

  const results = await organizeFiles({
    directory,
    config,
    onConflict: "skip"
  });

  assert.equal(results.skipped.length, 1);

  assert.equal(
    await fs.readFile(
      path.join(directory, "Images", "photo.jpg"),
      "utf8"
    ),
    "existing"
  );

  await fs.access(path.join(directory, "photo.jpg"));
});

test("renames files when a collision occurs", async (t) => {
  const directory = await createTempDirectory();

  t.after(() => fs.rm(directory, {
    recursive: true,
    force: true
  }));

  await fs.mkdir(path.join(directory, "Images"));

  await fs.writeFile(
    path.join(directory, "photo.jpg"),
    "new"
  );

  await fs.writeFile(
    path.join(directory, "Images", "photo.jpg"),
    "existing"
  );

  const results = await organizeFiles({
    directory,
    config,
    onConflict: "rename"
  });

  assert.equal(results.moved.length, 1);

  assert.equal(
    await fs.readFile(
      path.join(directory, "Images", "photo (1).jpg"),
      "utf8"
    ),
    "new"
  );
});
