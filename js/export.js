// Turns results into text for a spreadsheet.
const HEADINGS = ["Line", "Number", "Result", "Company or LLP", "Listed or unlisted", "State", "Year of incorporation", "Type", "Details"];

function toCells(row) {
  return [
    String(row.line),
    row.value,
    row.valid ? "Valid" : "Not valid",
    row.entity ?? "",
    row.listing ?? "",
    row.state ?? "",
    row.year ?? "",
    row.type ?? "",
    [...row.problems, ...row.notes].join(" "),
  ].map(safeCell);
}

// Pasted text that starts with = + - or @ would run as a formula in Excel.
const safeCell = (cell) => (/^[=+\-@]/.test(cell) ? `'${cell}` : cell);

export function toCsv(rows) {
  const quote = (cell) => (/[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  // The leading mark tells Excel the file is UTF-8.
  return "\uFEFF" + [HEADINGS, ...rows.map(toCells)].map((cells) => cells.map(quote).join(",")).join("\r\n");
}

export function toTsv(rows) {
  return [HEADINGS, ...rows.map(toCells)].map((cells) => cells.map((c) => c.replace(/\s+/g, " ")).join("\t")).join("\n");
}
