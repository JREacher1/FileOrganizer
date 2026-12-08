
export function printSummary(results, dryRun = false) {
  const prefix = dryRun ? "[PREVIEW]" : "[MOVED]";

  for (const item of results.moved) {
    console.log(`${prefix} ${item.file} -> ${item.destination}`);
  }

  for (const file of results.skipped) {
    console.log(`[SKIPPED] ${file}`);
  }

  for (const item of results.errors) {
    console.error(`[ERROR] ${item.file}: ${item.error}`);
  }

  console.log("\n--- Summary ---");
  console.log(`Files: ${results.moved.length}`);
  console.log(`Skipped: ${results.skipped.length}`);
  console.log(`Errors: ${results.errors.length}`);
}
