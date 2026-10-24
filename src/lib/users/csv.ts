/** One CSV cell. Cells that start with = + - @ are prefixed with ' so a spreadsheet never runs user text as a formula. */
function cell(value: string | number | null | undefined) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV text with a BOM so Excel reads Persian correctly. */
export function toCsv(rows: (string | number | null | undefined)[][]) {
  return "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
