// Pure checking logic: text in, plain objects out. No page code in here, so
// the same file runs in the browser and in the tests.
import { STATES, STATE_HINTS, TYPES, TYPE_HINTS } from "./codes.js";

// The six parts of a CIN, in order. `kind` says what characters are allowed.
export const CIN_PARTS = [
  { key: "listing", label: "Listing letter", size: 1, kind: "letter" },
  { key: "industry", label: "Industry code", size: 5, kind: "digit" },
  { key: "state", label: "State code", size: 2, kind: "letter" },
  { key: "year", label: "Year", size: 4, kind: "digit" },
  { key: "type", label: "Company type", size: 3, kind: "letter" },
  { key: "number", label: "Registration number", size: 6, kind: "digit" },
];
const CIN_LENGTH = 21;

// India's first company registration law dates from 1850.
const FIRST_YEAR = 1850;
// One-person companies were introduced by the Companies Act, 2013.
const FIRST_OPC_YEAR = 2013;

const CIN_SHAPE = /^[A-Z]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const CIN_LOOSE = /^([A-Z]+)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/;
// The same six parts with spaces or hyphens typed between them.
const CIN_SPACED = /(?<![A-Z0-9])([A-Z])[\s\-./]*(\d{5})[\s\-./]*([A-Z]{2})[\s\-./]*(\d{4})[\s\-./]*([A-Z]{3})[\s\-./]*(\d{6})(?![A-Z0-9])/g;
const LLPIN_SHAPE = /^[A-Z]{3}-?\d{4}$/;

const TO_DIGIT = { O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", B: "8" };
const TO_LETTER = { 0: "O", 1: "I", 2: "Z", 5: "S", 8: "B" };

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const fits = (text, kind) => (kind === "digit" ? /^\d+$/ : /^[A-Z]+$/).test(text);

export function thisYearInIndia(now = new Date()) {
  return Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", year: "numeric" }).format(now));
}

// Capitals, ordinary hyphens, and no invisible characters from PDFs or Excel.
function tidy(text) {
  return text
    .normalize("NFKC")
    .replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, "")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .toUpperCase()
    .trim();
}

// ---------------------------------------------------------------- one CIN

// Cut the text into the six parts. There are two ways to do it:
//  - by position, which needs exactly 21 characters
//  - where letters change to digits, which also works when one is missing
// Use whichever blames fewer parts, so the message points at the real mistake.
function splitCin(cin, thisYear) {
  const options = [];
  if (cin.length === CIN_LENGTH) {
    let at = 0;
    options.push(CIN_PARTS.map(({ size }) => cin.slice(at, (at += size))));
  }
  const loose = cin.match(CIN_LOOSE);
  if (loose) options.push(loose.slice(1));
  const faults = (texts) => texts.filter((text, i) => partProblem(CIN_PARTS[i], text, thisYear)).length;
  return options.sort((a, b) => faults(a) - faults(b))[0] ?? null;
}

function partProblem(part, text, thisYear) {
  const { key, label, size, kind } = part;
  if (text.length !== size) {
    const unit = kind === "digit" ? "digit" : "letter";
    return `${label} ${text} has ${plural(text.length, unit)}. It needs ${size}.`;
  }
  if (!fits(text, kind)) {
    const [wanted, found] = kind === "digit" ? ["digits", "letter"] : ["letters", "digit"];
    const odd = [...text].find((char) => !fits(char, kind));
    const what = /[A-Z0-9]/.test(odd) ? `the ${found} ${odd}` : `the symbol ${odd}`;
    return `${label} ${text} contains ${what}. It should be ${wanted} only.`;
  }
  switch (key) {
    case "listing":
      return /[LU]/.test(text) ? null : `First letter is ${text}. It must be L (listed) or U (unlisted).`;
    case "state":
      if (STATES[text]) return null;
      return `${text} is not a state code. ${STATE_HINTS[text] ?? ""}`.trim();
    case "type":
      if (TYPES[text]) return null;
      return `${text} is not a company type. ${TYPE_HINTS[text] ?? ""}`.trim();
    case "year":
      if (Number(text) > thisYear) return `Year ${text} is in the future.`;
      if (Number(text) < FIRST_YEAR) return `Year ${text} is before company registration began in India (${FIRST_YEAR}).`;
      return null;
    case "number":
      return text === "000000" ? "Registration number cannot be 000000." : null;
    default:
      return null;
  }
}

function checkCin(cin, thisYear) {
  const texts = splitCin(cin, thisYear);
  if (!texts) {
    const gap = CIN_LENGTH - cin.length;
    const problems = [];
    if (CIN_SHAPE.test(`U${cin}`)) problems.push("The first letter is missing. It must be L (listed) or U (unlisted).");
    if (/[^A-Z0-9]/.test(cin)) problems.push("A CIN has only letters and digits.");
    if (gap) problems.push(`${plural(cin.length, "character")}. A CIN has ${CIN_LENGTH}, so this is ${Math.abs(gap)} too ${gap > 0 ? "short" : "long"}.`);
    return { entity: "Company", valid: false, problems, notes: [], parts: null };
  }

  const problems = [];
  const parts = CIN_PARTS.map((part, i) => {
    const problem = partProblem(part, texts[i], thisYear);
    if (problem) problems.push(problem);
    return { key: part.key, text: texts[i], ok: !problem };
  });
  if (cin.length !== CIN_LENGTH) {
    problems.push(`That makes ${plural(cin.length, "character")} in all. A CIN has ${CIN_LENGTH}.`);
  }
  if (problems.length) return { entity: "Company", valid: false, problems, notes: [], parts };

  const [listing, industry, state, year, type, number] = texts;
  const notes = [];
  if (STATES[state].note) notes.push(STATES[state].note);
  if (Number(year) < STATES[state].since) {
    notes.push(`Unusual: the year is earlier than the ${state} registrar. Check it against the MCA record.`);
  }
  if (listing === "L" && TYPES[type].isPrivate) {
    notes.push("Unusual: it starts with L for listed, but this type of company cannot list its shares. Check it against the MCA record.");
  }
  if (type === "OPC" && Number(year) < FIRST_OPC_YEAR) {
    notes.push(`One-person companies began in ${FIRST_OPC_YEAR}, so this one was probably converted from another type.`);
  }
  return {
    entity: "Company",
    valid: true,
    problems,
    notes,
    parts,
    listing: listing === "L" ? "Listed" : "Unlisted",
    state: STATES[state].name,
    year,
    type: TYPES[type].name,
    industry,
    number,
  };
}

// -------------------------------------------------------------- one LLPIN

function checkLlpin(text) {
  const core = text.replace(/-/g, "");
  if (LLPIN_SHAPE.test(core)) {
    return {
      entity: "LLP", valid: true, problems: [], notes: [], parts: null,
      listing: "Unlisted", state: null, year: null, type: "Limited liability partnership",
    };
  }
  const letters = core.match(/^[A-Z]*/)[0].length;
  const digits = core.length - letters;
  const clean = /^[A-Z]*\d*$/.test(core);
  const problem = clean
    ? `This has ${plural(letters, "letter")} and ${plural(digits, "digit")}. An LLPIN has 3 letters, then 4 digits.`
    : "An LLPIN is 3 letters, then 4 digits, such as AAA-1234.";
  return { entity: "LLP", valid: false, problems: [problem], notes: [], parts: null };
}

// ------------------------------------------------- what kind of number is it

const OTHER_NUMBERS = [
  [/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, "This looks like a GSTIN, the GST number, not a CIN or LLPIN."],
  [/^[A-Z]{5}\d{4}[A-Z]$/, "This looks like a PAN, the income tax number, not a CIN or LLPIN."],
  [/^F\d{5}$/, "This looks like an FCRN, the number for a foreign company's Indian office, not a CIN."],
  [/^\d{8}$/, "This looks like a DIN, a director's number, not a CIN or LLPIN."],
  [/^\d{6}$/, "This looks like only the registration number, the last 6 digits of a CIN."],
];

function looksLikeCin(core) {
  const digits = (core.match(/\d/g) ?? []).length;
  const strays = (core.match(/[^A-Z0-9]/g) ?? []).length;
  return core.length >= 8 && core.length <= 40 && digits >= 5 && digits < core.length && strays <= 2;
}

function looksLikeLlpin(text) {
  const core = text.replace(/-/g, "");
  if (!/\d/.test(core) || !/[A-Z]/.test(core)) return false;
  return /^[A-Z]{1,5}-?\d{1,7}$/.test(text) || (core.length === 7 && /^[A-Z0-9-]+$/.test(text)) ||
    /^[A-Z0-9]{3}-[A-Z0-9]{3,5}$/.test(text);
}

// Letters and digits that look alike (O and 0, I and 1). Swap them wherever
// the wrong kind sits, and offer the result only if it then passes every check.
function suggestFix(core, thisYear) {
  const kinds = core.length === CIN_LENGTH
    ? CIN_PARTS.flatMap(({ size, kind }) => Array(size).fill(kind))
    : core.length === 7 ? [..."LLLDDDD"].map((c) => (c === "L" ? "letter" : "digit")) : null;
  if (!kinds) return null;
  const fixed = [...core].map((char, i) => {
    if (fits(char, kinds[i])) return char;
    if (i === 0 && core.length === CIN_LENGTH && char === "1") return "L";
    return (kinds[i] === "digit" ? TO_DIGIT : TO_LETTER)[char] ?? char;
  }).join("");
  if (fixed === core) return null;
  if (core.length === 7) return LLPIN_SHAPE.test(fixed) ? `${fixed.slice(0, 3)}-${fixed.slice(3)}` : null;
  return checkCin(fixed, thisYear).valid ? fixed : null;
}

// Check one number that has already been picked out of its line.
export function checkNumber(raw, { thisYear = thisYearInIndia() } = {}) {
  const text = tidy(raw);
  const core = text.replace(/[\s\-./]/g, "");
  let result;

  const other = OTHER_NUMBERS.find(([shape]) => shape.test(core));
  if (other) {
    result = { entity: null, valid: false, problems: [other[1]], notes: [], parts: null };
  } else if (CIN_SHAPE.test(core)) {
    result = checkCin(core, thisYear);
  } else if (looksLikeLlpin(text.replace(/\s/g, ""))) {
    result = checkLlpin(core);
  } else if (looksLikeCin(core)) {
    result = checkCin(core, thisYear);
  } else {
    result = {
      entity: null, valid: false, notes: [], parts: null,
      problems: ["This is not a CIN or LLPIN. A CIN has 21 characters. An LLPIN looks like AAA-1234."],
    };
  }

  const isLlpin = result.entity === "LLP";
  const value = result.valid && isLlpin ? `${core.slice(0, 3)}-${core.slice(3)}` : isLlpin ? text : result.entity ? core : text;
  return { ...result, value, suggestion: result.valid || !result.entity ? null : suggestFix(core, thisYear) };
}

// ------------------------------------------------------------ a whole list

// People paste from spreadsheets and letters, so a line may also hold a name,
// a bullet or a "CIN:" label. Return just the numbers when we can find them.
function numbersIn(line) {
  const text = tidy(line);
  const unlabelled = text.replace(/^(?:CIN|LLPIN)(?:\s*(?:NO|NUMBER)\b\.?)?\s*[:#=-]?\s*/, "");
  // A single number typed with spaces or hyphens between its parts.
  if (CIN_SHAPE.test(unlabelled.replace(/[\s\-./]/g, ""))) return [unlabelled];

  // Close the gaps first, so a spaced number beside a name stays in one piece.
  const joined = unlabelled.replace(CIN_SPACED, "$1$2$3$4$5$6");
  const words = joined.split(/[\s,;|"'()[\]:]+/).map((w) => w.replace(/^[-.]+|[-.]+$/g, "")).filter(Boolean);
  const found = words.filter((word) => {
    if (LLPIN_SHAPE.test(word)) return true;
    const core = word.replace(/-/g, "");
    return core.length >= 17 && core.length <= 25 && /^[A-Z0-9]+$/.test(core) && (core.match(/\d/g) ?? []).length >= 8;
  });
  if (found.length) return found;
  // "1. AAA-12B4": drop the bullet, keep the rest for the error message.
  return [unlabelled.replace(/^(?:\d{1,4}[.)]|[•*-])\s+/, "") || text];
}

// Check pasted text. Blank lines are skipped but still counted, so `line`
// always matches what the user sees in the box.
export function checkList(text, options = {}) {
  const settings = { thisYear: options.thisYear ?? thisYearInIndia() };
  const firstSeen = new Map();
  const rows = [];
  text.split(/\r\n|\r|\n/).forEach((lineText, index) => {
    if (!tidy(lineText)) return;
    const line = index + 1;
    for (const raw of numbersIn(lineText)) {
      const row = { line, raw, ...checkNumber(raw, settings) };
      if (row.entity) {
        if (firstSeen.has(row.value)) row.notes = [...row.notes, `Repeat of line ${firstSeen.get(row.value)}.`];
        else firstSeen.set(row.value, line);
      }
      rows.push(row);
    }
  });
  return rows;
}
