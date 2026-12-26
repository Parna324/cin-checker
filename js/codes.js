// Lookup tables for the coded parts of a CIN.
// Sources and open questions are listed in README.md.

// Characters 7-8. Strictly this is the registrar's code, which is why a few
// states have more than one. `note` is shown to the user when it helps.
export const STATES = {
  AN: { name: "Andaman and Nicobar Islands" },
  AP: { name: "Andhra Pradesh" },
  AR: { name: "Arunachal Pradesh" },
  AS: { name: "Assam" },
  BR: { name: "Bihar" },
  CH: { name: "Chandigarh" },
  CT: { name: "Chhattisgarh" },
  DD: { name: "Daman and Diu" },
  DL: { name: "Delhi" },
  DN: { name: "Dadra and Nagar Haveli" },
  GA: { name: "Goa" },
  GJ: { name: "Gujarat" },
  HP: { name: "Himachal Pradesh" },
  HR: { name: "Haryana" },
  JH: { name: "Jharkhand" },
  JK: { name: "Jammu and Kashmir" },
  KA: { name: "Karnataka" },
  KL: { name: "Kerala" },
  LD: { name: "Lakshadweep" },
  LH: { name: "Ladakh" },
  MH: { name: "Maharashtra" },
  ML: { name: "Meghalaya" },
  MN: { name: "Manipur" },
  MP: { name: "Madhya Pradesh" },
  MZ: { name: "Mizoram" },
  NL: { name: "Nagaland" },
  OD: { name: "Odisha" },
  OR: { name: "Odisha", note: "OR is the older code for Odisha." },
  PB: { name: "Punjab" },
  PY: { name: "Puducherry" },
  RJ: { name: "Rajasthan" },
  SK: { name: "Sikkim" },
  TG: { name: "Telangana", note: "TG is the older code for Telangana." },
  TN: { name: "Tamil Nadu" },
  TR: { name: "Tripura" },
  TS: { name: "Telangana" },
  UP: { name: "Uttar Pradesh" },
  UR: { name: "Uttarakhand", note: "UR is the older code for Uttarakhand." },
  UT: { name: "Uttarakhand" },
  WB: { name: "West Bengal" },

  // Second registrar offices inside a state.
  PN: { name: "Maharashtra", note: "PN is the Pune registrar." },
  TZ: { name: "Tamil Nadu", note: "TZ is the Coimbatore registrar." },

  // Registrars opened on 16 February 2026. The offices are official; the
  // two-letter codes come from a single secondary source.
  DC: { name: "Delhi", note: "DC is the Delhi-II registrar, opened in 2026.", since: 2026 },
  ME: { name: "Maharashtra", note: "ME is the Nagpur registrar, opened in 2026.", since: 2026 },
  MR: { name: "Maharashtra", note: "MR is the Mumbai-II registrar, opened in 2026.", since: 2026 },
  UW: { name: "Uttar Pradesh", note: "UW is the Noida registrar, opened in 2026.", since: 2026 },
  WR: { name: "West Bengal", note: "WR is the Kolkata-II registrar, opened in 2026.", since: 2026 },
};

// Codes people write by mistake, and what the CIN uses instead.
export const STATE_HINTS = {
  CG: "Chhattisgarh is CT in a CIN.",
  GU: "Gujarat is GJ in a CIN.",
  KR: "Kerala is KL and Karnataka is KA in a CIN.",
  UK: "Uttarakhand is UR or UT in a CIN.",
};

// Characters 13-15. `isPrivate` marks types whose shares cannot be listed.
export const TYPES = {
  PLC: { name: "Public limited company" },
  PTC: { name: "Private limited company", isPrivate: true },
  OPC: { name: "One-person company", isPrivate: true },
  GOI: { name: "Central government company" },
  SGC: { name: "State government company" },
  NPL: { name: "Not-for-profit (Section 8) company" },
  FLC: { name: "Public company, foreign subsidiary" },
  FTC: { name: "Private company, foreign subsidiary", isPrivate: true },
  GAP: { name: "Public company limited by guarantee" },
  GAT: { name: "Private company limited by guarantee", isPrivate: true },
  ULL: { name: "Public company with unlimited liability" },
  ULT: { name: "Private company with unlimited liability", isPrivate: true },
};

export const TYPE_HINTS = {
  PVT: "A private limited company is PTC.",
  LTD: "A public limited company is PLC and a private one is PTC.",
  PUB: "A public limited company is PLC.",
  LLP: "An LLP has an LLPIN, such as AAA-1234, not a CIN.",
};
