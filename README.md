![ReachPilot](banner.svg)

# ReachPilot — Lead Cleanup Kit

Offline lead-list cleanup for messy Egypt/GCC lists: phone normalisation
(including Arabic-Indic digits), duplicate merging with an audit trail, and
quality flags — in one stdlib-only Python file, at zero cost.

![ReachPilot demo — synthetic data](docs/screenshot.svg)

![ReachPilot free sample](docs/demo.svg)

## ▶ Free 50-row sample — try it in the browser

Open **`index.html`** (double-click it, or serve the folder: `python3 -m http.server 8000`
then visit `http://localhost:8000`). Paste/upload a CSV or load the synthetic demo, press
**Clean my free sample**, and download `clean.csv`, `duplicates.csv` (audit trail) and
`report.md`. It runs 100% locally (`reachpilot.js`, no network, no upload) and caps the free
sample at 50 rows, reporting truncation instead of hiding it.

**Positioning (30 Dec 2026):** ReachPilot is closed as a standalone project and lives on as an
**add-on/upsell inside ZE Outsourcing and ZA Media offers**. No new cold outreach is sent from
this repo or page — it only cleans lists a client hands over. If a firm from the December
outreach replies on its own, the promised free 50-row sample is delivered with this tool.

## What it does

Takes a CSV exported from chats, sheets or a CRM and produces three files:
`clean.csv` (ready to use), `duplicates.csv` (every removed row, the reason it
was merged, and which row was kept) and `summary.md` / `summary.json`
(before/after counts and data-quality metrics). Nothing is silently dropped:
invalid phones and emails are flagged, not deleted.

## The problem

Lead lists in this market arrive as a mix of `0100…`, `+20 100…`, `0020…`,
`050…` (UAE/Saudi), Arabic-Indic digits (٠١٠٠…), Arabic or English headers, and
the same person entered three times from Instagram, WhatsApp and a referral.
Follow-up breaks, the same customer gets messaged twice, and nobody can say
how many real, reachable leads the list actually contains.

## How it works

1. **Map columns** — Arabic and English header aliases (`الاسم`, `رقم الموبايل`,
   `الإيميل`, `name`, `whatsapp`, …) are recognised automatically.
2. **Normalise phones** to international format for 18 Arab countries
   (EG/AE/SA/KW/QA/BH/OM/JO/LB/MA/DZ/TN/IQ/PS/SD/LY/YE/SY), handling
   `+`/`00`/local forms, extensions and Arabic-Indic digits; local numbers use
   `--default-country`, with unambiguous patterns (e.g. Egyptian `01…`) winning.
3. **Validate emails** and canonicalise them for matching (Gmail dots and
   `+tags` ignored).
4. **Merge duplicates** with union-find: exact phone/email matches first, then
   a fuzzy pass (similar Arabic/English name + company, name + city, or phone
   suffix + similar name) — conservative enough to keep two different people
   who share a name.
5. **Keep the most complete row**, back-fill missing fields from its
   duplicates, and write the audit files.

## Quick start

Requires Python 3.9+ only — no installs, no network, no API keys.

```bash
python3 clean_leads.py sample_leads.csv --outdir out --default-country EG
python3 -m unittest test_clean_leads -v
node test_reachpilot.js   # browser-engine tests, no installs
```

## Example output (synthetic demo, actually run)

```text
{"input_rows": 26, "clean_rows": 18, "duplicates_removed": 8, "duplicate_pct": 30.8,
 "duplicate_groups": 7, "missing_phone": 0, "invalid_phone": 1, "missing_email": 0,
 "invalid_email": 1, "missing_name": 1, "missing_company": 1,
 "reachable_phone_or_email": 18, "default_country": "EG"}
Wrote out/clean.csv, out/duplicates.csv, out/summary.md
```

The 26-row synthetic sample (same people in Arabic and English, mixed phone
formats) cleans to 18 reachable leads; the 8 removed rows are each explained
in `duplicates.csv`, e.g. `same phone +201001234567`.

## Features

- Arabic + English headers, names and digits; Arabic name normalisation
  (hamza/yaa/taa-marbuta variants, diacritics) for matching
- 18-country phone rules with validity checks, not just reformatting
- Fuzzy dedupe with per-row merge reasons and `duplicates_merged` counts
- Quality flags per row: `missing_name`, `invalid_phone`, `invalid_email`, …
- Extra columns in your CSV are preserved untouched

## Tech stack

Python 3 standard library only (`csv`, `re`, `unicodedata`, `difflib`) · CSV in/out

## Tests

6/6 unit tests passing (`python3 -m unittest test_clean_leads -v`, run
2026-12-20): Egyptian/UAE/Saudi/Kuwaiti phone forms, Arabic-Indic digits,
invalid inputs, email canonicalisation, Arabic name normalisation, and an
end-to-end Arabic-header CSV.

## Original vs ready-made (honest)

This is original, dependency-free code — not a fork. Ready-made alternatives
exist: **OpenRefine** (free and powerful for clustering, but a desktop tool
with a learning curve and no Egypt/GCC phone or Arabic-header rules built
in), paid dedupe/enrichment services (per-record pricing, and your list leaves
your machine), and Python record-linkage libraries (a library, not a finished
cleanup with an audit trail). ReachPilot is deliberately the lightweight
option: one file, runs offline on a client's own list, tuned for Arabic names
and regional phone formats. It does not enrich data or verify that a number
is in service — it cleans what you already have.

## Where it sits in the lead pipeline

GCC prospect research → **ReachPilot (cleanup)** → LeadPro (pipeline/CRM) →
sector follow-up kits such as Roofing AI Operations. ReachPilot is stage 2:
nothing downstream works until the list is clean and deduplicated.

## Status (honest)

Working add-on, tested end-to-end on synthetic data (Python CLI 6/6 tests +
browser engine tests, re-run 30 Dec 2026). Pre-revenue, no paying client yet:
December GCC outreach (44 emails / 37 firms + 28 follow-ups) got zero replies,
so standalone selling stopped 30 Dec 2026 — ZE/ZA add-on only.

## Privacy note

This repository contains no client data, no prospect lists, no credentials and
no personal contact details. All demo/sample data is synthetic (`example.com`
addresses, fictional names and businesses).

---

Part of the portfolio of **Enjy Alkady** — AI operations & automation for small
businesses (Egypt / GCC). More projects: https://github.com/enjyalkady1988155-design
