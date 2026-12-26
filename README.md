# CIN checker

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs). The page says whether each one is valid, what is wrong if it is not, and what it means: company or LLP, listed or unlisted, state, year of incorporation and company type.

Plain HTML, CSS and JavaScript. No framework, no build step, and nothing pasted leaves the browser.

## Run it

```
npm start     # opens a local server
npm test      # 13 tests, needs Node 18 or later
```

## Files

| File | Job |
| --- | --- |
| `js/codes.js` | State and company type codes |
| `js/checker.js` | Finds the numbers in the text and checks them |
| `js/export.js` | Copy and CSV output |
| `js/app.js` | Connects the page to the checker |
| `tests/checker.test.js` | Tests, including real CINs |
| `ai-chats/` | The AI conversations behind this project |

## How a CIN is read

`L 17110 MH 1973 PLC 019786`

| Characters | Part | Rule |
| --- | --- | --- |
| 1 | Listing | L or U |
| 2 to 6 | Industry | 5 digits |
| 7 to 8 | State | A known registrar code |
| 9 to 12 | Year | 1850 to this year, in Indian time |
| 13 to 15 | Type | One of 12 known codes |
| 16 to 21 | Registration number | 6 digits, not 000000 |

An LLPIN is 3 letters and 4 digits. It does not contain a state or a year, so the page says so.

## Decisions

- **Valid means correctly formed.** The page does not look anything up, so it cannot say that a company exists.
- **Rare is not the same as wrong.** An "L" number with a private company type is reported as valid, with a warning.
- **The industry code is checked but not translated.** The official industry list has been revised several times, so the same code can mean different things in different years.
- **Look-alike characters are never fixed silently.** If swapping O for 0 or I for 1 makes a valid number, the page suggests it and the user decides.

## What to know about the codes

The state codes come from published lists, checked against real CINs where possible (for example `LH` for Ladakh and `TZ` for Coimbatore).

The codes `DC`, `ME`, `MR`, `UW` and `WR` are for registrar offices opened on 16 February 2026. The offices are [official](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2210213&reg=3&lang=1), but the two-letter codes come from [one secondary source](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html).

Fonts: Geist and Geist Mono, under the SIL Open Font License (`fonts/OFL.txt`).
