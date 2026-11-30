export const SOLD_OUT_VISIBLE_MS = 30 * 60 * 1000;

// Add the nullable deadline to existing databases when the feature first runs.
// Retrying the query is safe, including when two requests add the column together.
export async function withProductVisibility(db, query) {
  try {
    return await query();
  } catch (error) {
    if (!String(error.message).includes("no such column: hide_after")) throw error;
    try {
      await db.prepare("ALTER TABLE products ADD COLUMN hide_after INTEGER").run();
    } catch (migrationError) {
      if (!String(migrationError.message).includes("duplicate column name: hide_after")) throw migrationError;
    }
    return query();
  }
}
