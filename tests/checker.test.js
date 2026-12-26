import { test } from "node:test";
import assert from "node:assert/strict";
import { checkList, checkNumber, thisYearInIndia } from "../js/checker.js";
import { toCsv } from "../js/export.js";

const opts = { thisYear: 2026 };
const one = (text) => checkNumber(text, opts);
const list = (text) => checkList(text, opts);
const RIL = "L17110MH1973PLC019786";

test("reads the CIN from the brief", () => {
  const r = one(RIL);
  assert.equal(r.valid, true);
  assert.deepEqual([r.entity, r.listing, r.state, r.year, r.type], ["Company", "Listed", "Maharashtra", "1973", "Public limited company"]);
});

test("reads real CINs of different kinds", () => {
  const real = {
    L99999MH1863PLC000002: ["Listed", "Maharashtra", "1863"],
    U62013MH2023PTC411571: ["Unlisted", "Maharashtra", "2023"],
    U40102LH2009PTC003068: ["Unlisted", "Ladakh", "2009"],
    U40100DN2012GOI000405: ["Unlisted", "Dadra and Nagar Haveli", "2012"],
    U51109UR2001PTC025897: ["Unlisted", "Uttarakhand", "2001"],
    U82990UT2024PTC017679: ["Unlisted", "Uttarakhand", "2024"],
    U02919TZ2005PTC011603: ["Unlisted", "Tamil Nadu", "2005"],
  };
  for (const [cin, want] of Object.entries(real)) {
    const r = one(cin);
    assert.equal(r.valid, true, cin);
    assert.deepEqual([r.listing, r.state, r.year], want);
  }
});

test("reads LLPINs without inventing a state or year", () => {
  for (const text of ["AAA-1234", "aaa1234", "ACA–6022"]) {
    const r = one(text);
    assert.equal(r.valid, true, text);
    assert.deepEqual([r.entity, r.state, r.year], ["LLP", null, null]);
  }
  assert.equal(one("aaa1234").value, "AAA-1234");
});

test("names the exact part that is wrong", () => {
  const cases = [
    ["X17110MH1973PLC019786", /First letter is X/],
    ["L17110XX1973PLC019786", /XX is not a state code/],
    ["L17110UK1973PLC019786", /UR or UT/],
    ["L17110MH2027PLC019786", /2027 is in the future/],
    ["L17110MH1799PLC019786", /1799 is before/],
    ["L17110MH1973PVT019786", /PVT is not a company type.*PTC/],
    ["L17110MH1973PLC000000", /cannot be 000000/],
    ["L17110MH1973PLC01978", /Registration number 01978 has 5 digits/],
    ["L1711MH1973PLC019786", /Industry code 1711 has 4 digits/],
    ["L1711MH1973PLC0197866", /Industry code 1711 has 4 digits/],
    ["LL17110MH1973PLC019786", /Listing letter LL has 2 letters/],
    ["17110MH1973PLC019786", /first letter is missing/],
    ["L17110M11973PLC019786", /^State code M1 contains the digit 1\. It should be letters only\.$/],
    ["UO1100MH2020PTC123456", /^Industry code O1100 contains the letter O\. It should be digits only\.$/],
    ["AA-1234", /2 letters and 4 digits/],
    ["AAA-12345", /3 letters and 5 digits/],
  ];
  for (const [text, want] of cases) {
    const r = one(text);
    assert.equal(r.valid, false, text);
    assert.match(r.problems.join(" "), want);
  }
});

test("reports every problem, not only the first", () => {
  assert.equal(one("X17110QQ2050ABC019786").problems.length, 4);
});

test("offers a fix for look-alike characters only when the result is valid", () => {
  assert.equal(one("L1711OMH1973PLCO19786").suggestion, RIL);
  assert.equal(one("AAA-I234").suggestion, "AAA-1234");
  assert.equal(one("L1711OXX1973PLC019786").suggestion, null);
});

test("recognises other Indian numbers", () => {
  assert.match(one("AAACR5055K").problems[0], /PAN/);
  assert.match(one("27AAACR5055K1ZH").problems[0], /GSTIN/);
  assert.match(one("F01234").problems[0], /FCRN/);
  assert.match(one("01234567").problems[0], /DIN/);
  assert.equal(one("hello").entity, null);
});

test("warns about valid but unusual combinations", () => {
  assert.match(one("L17110MH1973PTC019786").notes.join(), /cannot list/);
  assert.match(one("U17110MH2005OPC019786").notes.join(), /converted/);
  assert.match(one("U62011UW2020PTC000123").notes.join(), /earlier than the UW registrar/);
});

test("finds the number in messy lines", () => {
  for (const text of [
    RIL.toLowerCase(), `  ${RIL}  `, `1. ${RIL}`, `CIN: ${RIL}`, `Reliance Industries Ltd, ${RIL}, Mumbai`,
    "L17110 MH 1973 PLC 019786", "L17110-MH-1973-PLC-019786",
    "Reliance Industries Ltd L17110 MH 1973 PLC 019786", "L 17110 MH 1973 PLC 019786, Mumbai 400021", `\u200B${RIL}\u00A0`,
  ]) {
    const rows = list(text);
    assert.equal(rows.length, 1, text);
    assert.equal(rows[0].value, RIL, text);
    assert.equal(rows[0].valid, true, text);
  }
  assert.equal(list(`${RIL}, AAA-1234`).length, 2);
});

test("keeps line numbers across blank lines and marks repeats", () => {
  const rows = list(`\r\n${RIL}\r\n\r\n${RIL.toLowerCase()}\r\n`);
  assert.deepEqual(rows.map((r) => r.line), [2, 4]);
  assert.match(rows[1].notes.join(), /Repeat of line 2/);
  assert.deepEqual(list("  \n\n\t"), []);
});

test("copes with huge input", () => {
  assert.equal(list(`${RIL}\n`.repeat(20000)).length, 20000);
  assert.equal(list("A1".repeat(100000))[0].valid, false);
});

test("uses the year in India", () => {
  assert.equal(thisYearInIndia(new Date("2026-12-31T19:00:00Z")), 2027);
});

test("CSV quotes text and disarms formulas", () => {
  const csv = toCsv(list('=HYPERLINK("x"),1'));
  assert.ok(csv.includes(`"'=HYPERLINK(""X""),1"`), csv);
});
