/**
 * Initializes or verifies the worksheets and column headers of
 * `Vedhamani_2027_Personal_Planner` using GOOGLE_SHEETS_ID and service account env vars.
 *
 * Usage:
 *   node --env-file=.env.local scripts/setup-spreadsheet.mjs
 */
import { ensureSpreadsheetSchema, getSyncStatus, syncMonthlySummary } from '../server/sheets.js';

async function main() {
  console.log('Verifying Google Sheets schema...');
  await ensureSpreadsheetSchema({ force: true });
  const status = await getSyncStatus();
  const summary = await syncMonthlySummary();
  console.log('Connected:', status.connected);
  console.log('Spreadsheet:', status.spreadsheetName);
  console.log('Tabs:', status.sheets.join(', '));
  console.log('Tasks found:', summary.overview.totalTasks);
}

main().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
