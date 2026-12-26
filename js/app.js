// Connects the page to the checker.
import { checkList } from "./checker.js";
import { toCsv, toTsv } from "./export.js";

const EXAMPLES = [
  "L17110MH1973PLC019786",
  "U62013MH2023PTC411571",
  "AAA-1234",
  "l99999mh1863plc000002",
  "U72200KA20O9PTC049889",
  "U74999XX2019PTC12345",
];
const PAGE_SIZE = 100;
const MAX_SHOWN = 60;

const $ = (id) => document.getElementById(id);
const input = $("numbers");
const body = $("rows");
let rows = [];
let filter = "all";
let shown = PAGE_SIZE;
let timer;

// Text always goes in as text, never as HTML, because it was pasted by a user.
function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter((child) => child != null));
  return node;
}

// ------------------------------------------------------------------ rows

function numberView(row) {
  const code = el("span", "code");
  if (row.parts) {
    for (const part of row.parts) code.append(el("span", part.ok ? "part" : "part bad", part.text));
  } else if (row.value.length > MAX_SHOWN) {
    code.append(`${row.value.slice(0, MAX_SHOWN)}… (${row.value.length.toLocaleString("en-IN")} characters)`);
    code.classList.add("loose");
  } else {
    code.append(row.value);
    if (!row.entity) code.classList.add("loose");
  }
  return code;
}

function cell(label, value, missing) {
  const td = el("td", value ? "" : "missing", value ?? missing);
  td.setAttribute("role", "cell");
  td.dataset.label = label;
  return td;
}

function rowView(row) {
  const tr = el("tr", row.valid ? "" : "invalid");
  tr.setAttribute("role", "row");

  const line = el("td", "line", String(row.line));
  line.setAttribute("role", "cell");
  line.dataset.label = "Line";

  const verdict = el("span", `verdict ${row.valid ? "ok" : "no"}`, row.valid ? "Valid" : "Not valid");
  const main = el("th", "main", el("div", "headline", numberView(row), verdict));
  main.scope = "row";
  main.setAttribute("role", "rowheader");
  for (const note of row.notes) main.append(el("p", "note", note));
  tr.append(line, main);

  if (row.valid) {
    const absent = "Not in an LLPIN";
    tr.append(
      cell("Entity", row.entity),
      cell("Listing", row.listing),
      cell("State", row.state, absent),
      cell("Year", row.year, absent),
      cell("Type", row.type),
    );
    return tr;
  }

  const why = el("td", "why");
  why.colSpan = 5;
  why.setAttribute("role", "cell");
  if (row.entity) why.append(el("p", "looks", row.entity === "LLP" ? "Looks like an LLP number" : "Looks like a company number"));
  why.append(el("ul", "", ...row.problems.map((problem) => el("li", "", problem))));
  if (row.suggestion) {
    const fix = el("button", "fix", "Use this");
    fix.type = "button";
    fix.setAttribute("aria-label", `Replace line ${row.line} with ${row.suggestion}`);
    fix.addEventListener("click", () => applyFix(row));
    why.append(el("p", "suggest", "Did you mean ", el("span", "code", row.suggestion), "? ", fix));
  }
  tr.append(why);
  return tr;
}

function applyFix(row) {
  const lines = input.value.split(/\r\n|\r|\n/);
  const at = lines[row.line - 1].toUpperCase().indexOf(row.raw);
  const old = lines[row.line - 1];
  lines[row.line - 1] = at < 0 ? row.suggestion : old.slice(0, at) + row.suggestion + old.slice(at + row.raw.length);
  input.value = lines.join("\n");
  check();
  say(`Line ${row.line} changed to ${row.suggestion}.`);
  $("results-title").focus();
}

// --------------------------------------------------------------- the page

const visibleRows = () => rows.filter((row) => filter === "all" || row.valid === (filter === "valid"));

function render() {
  const has = rows.length > 0;
  const valid = rows.filter((row) => row.valid).length;
  const wrong = rows.length - valid;
  $("empty").hidden = has;
  $("results").hidden = !has;
  $("clear").hidden = !input.value;
  $("jump").hidden = !has;
  if (!has) return body.replaceChildren();

  const n = (count) => count.toLocaleString("en-IN");
  $("results-title").textContent = `${n(rows.length)} ${rows.length === 1 ? "number" : "numbers"} checked`;
  $("jump").textContent = `See ${rows.length === 1 ? "the result" : `${n(rows.length)} results`}`;
  $("count-all").textContent = n(rows.length);
  $("count-valid").textContent = n(valid);
  $("count-invalid").textContent = n(wrong);
  for (const button of document.querySelectorAll("[data-filter]")) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }

  const list = visibleRows();
  body.replaceChildren(...list.slice(0, shown).map(rowView));
  $("table").hidden = !list.length;
  $("none").hidden = list.length > 0;
  $("none").textContent = filter === "valid" ? "None of these numbers are valid." : "Nothing wrong here. Every number is valid.";
  const left = list.length - shown;
  $("more").hidden = left <= 0;
  $("more").textContent = `Show ${n(Math.min(left, PAGE_SIZE))} more of ${n(Math.max(left, 0))}`;
}

function check() {
  clearTimeout(timer);
  rows = checkList(input.value);
  shown = PAGE_SIZE;
  if (!rows.length) filter = "all";
  render();
  if (rows.length) {
    const wrong = rows.filter((row) => !row.valid).length;
    say(`${rows.length} checked. ${wrong ? `${wrong} not valid.` : "All valid."}`);
  } else say("");
}

const say = (message) => { $("status").textContent = message; };

// ---------------------------------------------------------------- events

input.addEventListener("input", (event) => {
  clearTimeout(timer);
  // A paste is finished at once. Typing gets a pause so half a number is not
  // marked wrong on every key.
  timer = setTimeout(check, event.inputType === "insertFromPaste" ? 0 : 400);
});

$("example").addEventListener("click", () => {
  input.value = EXAMPLES.join("\n");
  filter = "all";
  check();
  if (matchMedia("(max-width: 1099px)").matches) goToResults();
});

$("clear").addEventListener("click", () => {
  input.value = "";
  check();
  input.focus();
});

function goToResults() {
  $("results-title").focus({ preventScroll: true });
  $("results").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
$("jump").addEventListener("click", () => { check(); goToResults(); });

for (const button of document.querySelectorAll("[data-filter]")) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    shown = PAGE_SIZE;
    render();
  });
}

$("more").addEventListener("click", () => {
  const next = shown;
  shown += PAGE_SIZE;
  render();
  const row = body.rows[next];
  if (row) { row.tabIndex = -1; row.focus({ preventScroll: true }); }
});

$("copy").addEventListener("click", async () => {
  const list = visibleRows();
  try {
    await navigator.clipboard.writeText(toTsv(list));
    flash("Copied");
    say(`${list.length} rows copied. Paste them into a spreadsheet.`);
  } catch {
    flash("Copy blocked");
    say("Your browser blocked copying. Download the CSV instead.");
  }
});
function flash(message) {
  $("copy").textContent = message;
  setTimeout(() => { $("copy").textContent = "Copy table"; }, 2000);
}

$("download").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([toCsv(visibleRows())], { type: "text/csv;charset=utf-8" }));
  const link = el("a");
  link.href = url;
  link.download = "cin-check.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Some browsers restore the box after a reload.
if (input.value) check(); else render();
