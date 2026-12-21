// Optional nightly content refresh. Enable with ENABLE_IMPORT_CRON=true.
// Schedule with IMPORT_CRON (default 03:00 server time).
const cron = require("node-cron");
const { runImporters } = require("../importers");

let running = false;

function startNightlyImport() {
  if (process.env.ENABLE_IMPORT_CRON !== "true") return null;
  const schedule = process.env.IMPORT_CRON || "0 3 * * *";
  if (!cron.validate(schedule)) {
    console.error(`IMPORT_CRON "${schedule}" is not a valid cron expression; nightly import disabled.`);
    return null;
  }
  console.log(`Nightly content import scheduled: ${schedule}`);
  return cron.schedule(schedule, async () => {
    if (running) return;
    running = true;
    try {
      console.log("Nightly import started");
      await runImporters();
    } catch (err) {
      console.error("Nightly import failed:", err.message);
    } finally {
      running = false;
    }
  });
}

module.exports = { startNightlyImport };
