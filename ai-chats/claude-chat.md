---
title: "Code overview"
date: 2026-12-26
createdAt: "2026-12-26 21:22:38"
updatedAt: "2026-12-26 22:41:13"
exportedAt: "2026-12-26 22:51:21"
messageCount: 8
projectName: ""
model: "claude-sonnet-5-6"
sourceId: "9b572ff7-4be7-3a79-868d-109bfad01b4b"
tags:
  - "Claude"
  - "Obsidian"
url: "https://claude.ai/chat/9b572ff7-4be7-3a79-868d-109bfad01b4b"
---

## You

`id:261226-2122` ^261226-212238

What the code does overall

Attachment: [Attachment.txt](attachments/Code-overview/Attachment.txt) `attachments/Code-overview/Attachment.txt`

---

## Claude

`id:261226-2122` ^261226-212244

This code **validates Indian business registration numbers**: CINs (for companies) and LLPINs (for limited liability partnerships). You paste in text and it returns a result object for each number. It contains no page code, so it runs both in the browser and in tests.

It works in three layers:

1. **`checkList`** takes the pasted text line by line, picks out the numbers even when there are names, bullets or "CIN:" labels around them, and flags repeats. Line numbers match what the user sees, including blank lines.

2. **`checkNumber`** tidies one entry (capitals, odd hyphens, invisible characters) and works out what it is. It also recognises likely mix-ups such as a GSTIN, PAN or DIN and says so.

3. **The CIN and LLPIN checks** do the actual validation. An LLPIN only needs the right shape (3 letters, then 4 digits). A 21-character CIN is split into six parts, each checked separately:

| Part | Length | Check |
|---|---|---|
| Listing letter | 1 | L (listed) or U (unlisted) |
| Industry code | 5 | digits only |
| State code | 2 | a known state code |
| Year | 4 | from 1850 to the current year in India |
| Company type | 3 | a known type |
| Registration number | 6 | digits, not all zeros |

A valid CIN is also decoded into listing status, state, year, company type, industry code and registration number. Some odd but possible combinations get a **note** rather than being rejected, such as a private company marked as listed.

When a number fails, the errors name the part that's wrong. It may also **suggest a fix** for look-alike characters (O/0, I/1, S/5), but for a CIN only if the corrected version passes every check.

It checks **format and plausibility only**. It doesn't look anything up with the Ministry of Corporate Affairs (MCA), so a "valid" number may not belong to any real company or LLP. The state and company type lists come from `codes.js`, which isn't included here.

---

## You

`id:261226-2122` ^261226-212257

* What happens with spaces, small letters or duplicates

---

## Claude

`id:261226-2123` ^261226-212306

**Small letters** are fine. Everything is converted to capitals first, so `aaa-1234` and `AAA-1234` are treated the same, and the returned `raw` and `value` are in capitals.

**Spaces** depend on what else is on the line:

- A number on its own, such as `U12345 MH 2010 PTC 123456` or `AAA 1234`, works. Spaces are removed before checking.
- Leading and trailing spaces are trimmed, and blank lines are skipped but still counted.
- A spaced number **next to a name**, such as `Acme Ltd U12345 MH 2010 PTC 123456`, will likely fail. The line is split into words, no single word looks like a number, so the whole line is checked, name included.

**Duplicates** are kept and flagged, not removed. The first occurrence is left alone, and each later one gets the note `Repeat of line N`. A repeat doesn't make a number invalid.

Matching uses the cleaned-up `value`, so case doesn't matter, and for valid numbers neither do spaces or hyphens (`AAA1234` matches `AAA-1234`). Two limits:

- A **badly formed LLPIN** keeps its spaces and hyphens in `value`, so the same mistake typed two ways isn't flagged.
- Entries not recognised as a company or LLP number (such as a PAN or GSTIN) are never flagged as repeats.

---

## You

`id:261226-2240` ^261226-224038

What each part of a CIN means

---

## Claude

`id:261226-2240` ^261226-224042

Take `U72200MH2010PTC123456` (a made-up example):

| Part | Example | Meaning |
|---|---|---|
| Listing letter | `U` | Whether the company's shares are listed on a stock exchange: `L` listed, `U` unlisted |
| Industry code | `72200` | The business activity at registration, based on India's National Industrial Classification (NIC) |
| State code | `MH` | The state of registration, here Maharashtra |
| Year | `2010` | The year of incorporation |
| Company type | `PTC` | The legal kind of company, here a private limited company |
| Registration number | `123456` | The number given by the Registrar of Companies (ROC) |

Common company type codes include:

- `PLC`: public limited company
- `PTC`: private limited company
- `OPC`: one-person company
- `GOI`: Union government company
- `SGC`: state government company
- `NPL`: not-for-profit company (Section 8)
- `FTC`: private subsidiary of a foreign company

Your code takes its accepted list from `codes.js`, so it may differ from this one.

A CIN can change if, for example, the company gets listed, changes its registered state or converts to another type. The industry code may also be out of date if the business has since changed, and your code only checks that it is five digits.

---

## You

`id:261226-2240` ^261226-224056

Create a spreadsheet from your last answer.

---

## Claude

`id:261226-2241` ^261226-224113

I'll put the CIN parts and company type codes into a spreadsheet.

I made a [spreadsheet](https://claude.ai/artifact/AomcwC3dxSHsc5HLx5VQj4) with two tabs: **CIN parts** (each part, its example and meaning) and **Company types** (the common codes).

The company type list is from general knowledge, so check it against your `codes.js` before relying on it.

### CIN parts and company types

> Source file: [CIN parts and company types](https://claude.ai/artifact/AomcwC3dxSHsc5HLx5VQj4)
