
import path from "node:path";
import { loadConfig } from "./config.js";
import { organizeFiles } from "./organizer.js";
import { printSummary } from "./logger.js";

// Po wykonaniu organizeFiles:
printSummary(results, options.dryRun);
function parseArguments(args) {
  const options = {
    directory: null,
    config: null,
    dryRun: false,
    onConflict: "skip",
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case "--help":
      case "-h":
        options.help = true;
        break;

      case "--dry-run":
        options.dryRun = true;
        break;

      case "--config":
      case "-c":
        options.config = args[++i];

        if (!options.config) {
          throw new Error("Missing value for --config");
        }
        break;

      case "--on-conflict":
        options.onConflict = args[++i];

        if (!options.onConflict) {
          throw new Error("Missing value for --on-conflict");
        }
        break;

      default:
        if (arg.startsWith("-")) {
          throw new Error(`Unknown option: ${arg}`);
        }

        if (options.directory) {
          throw new Error("Only one directory can be specified.");
        }

        options.directory = arg;
    }
  }

  return options;
}

function showHelp() {
  console.log(`
File Organizer CLI

Usage:
  file-organizer <directory> [options]

Options:
  -c, --config <path>       Configuration file
  --dry-run                 Preview without moving files
  --on-conflict <strategy> skip | rename
  -h, --help                Show help

Examples:
  file-organizer ./downloads
  file-organizer ./downloads --dry-run
  file-organizer ./downloads --config ./organizer.config.json
  file-organizer ./downloads --on-conflict rename
`);
}

export async function runCli(args = process.argv.slice(2)) {
  try {
    const options = parseArguments(args);

    if (options.help) {
      showHelp();
      return;
    }

    if (!options.directory) {
      showHelp();
      throw new Error("Please specify a directory.");
    }

    const config = await loadConfig(options.config);

    const directory = path.resolve(options.directory);

    console.log(`\nOrganizing: ${directory}`);
    console.log(
      options.dryRun ? "Mode: DRY RUN\n" : "Mode: LIVE\n"
    );

    const results = await organizeFiles({
      directory,
      config,
      dryRun: options.dryRun,
      onConflict: options.onConflict
    });

    for (const item of results.moved) {
      console.log(
        `${options.dryRun ? "[PREVIEW]" : "[MOVED]"} ${item.file} -> ${item.destination}`
      );
    }

    for (const file of results.skipped) {
      console.log(`[SKIPPED] ${file}`);
    }

    for (const item of results.errors) {
      console.error(`[ERROR] ${item.file}: ${item.error}`);
    }

    console.log("\nSummary:");
    console.log(`Moved: ${results.moved.length}`);
    console.log(`Skipped: ${results.skipped.length}`);
    console.log(`Errors: ${results.errors.length}`);

    if (results.errors.length > 0) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(`\nError: ${error.message}`);
    process.exitCode = 1;
  }
}
