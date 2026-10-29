type DbError = { code?: string; message?: string };

/**
 * True when a write failed only because `column` doesn't exist yet: its migration hasn't been run in the
 * Supabase SQL Editor. PostgREST reports that as PGRST204 ("Could not find the … column"), Postgres as 42703.
 */
export function isMissingColumn(error: DbError | null, column: string) {
  return Boolean(error && (error.code === "PGRST204" || error.code === "42703") && error.message?.includes(column));
}

/**
 * Runs `write(row)`. If `column` isn't in the table yet, writes again without it, so the rest still saves
 * before the migration has run; when that column holds a value it can't be dropped silently, so the result
 * says `needsMigration` instead.
 */
export async function writeWithOptionalColumn<R extends Record<string, unknown>, E extends DbError>(
  row: R,
  column: keyof R & string,
  write: (row: Partial<R>) => PromiseLike<{ error: E | null }>,
): Promise<{ error: E | null; needsMigration: boolean }> {
  const first = await write(row);
  if (!isMissingColumn(first.error, column)) return { error: first.error, needsMigration: false };
  if (row[column]) return { error: first.error, needsMigration: true };
  const rest: Partial<R> = { ...row };
  delete rest[column];
  const { error } = await write(rest);
  return { error, needsMigration: false };
}
