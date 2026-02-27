# Laptop MDM — SimpleMDM Sidebar for Google Sheets

A Google Sheets sidebar integration that lets operations staff search, view, lock, and wipe laptops directly from the inventory spreadsheet — no more switching between SimpleMDM and Google Sheets.

Built for [Pursuit](https://www.pursuit.org) to streamline device management across 250+ laptops.

---

## Problem

Victoria (operations) manages Pursuit's laptop inventory in a Google Sheet. When a staff member or fellow leaves the program, she needs to remotely wipe their laptop. The current process:

1. Open Google Sheet, find the person's row, copy the serial number
2. Open a new tab, log into SimpleMDM
3. Search for the device, verify it's correct
4. Click wipe, confirm
5. Go back to the Sheet, manually update the Status column and add a note

**5+ steps across 2 tools, ~3-5 minutes per device, with no safety checks.** Wrong serial = wrong device wiped. Forget to update the sheet = no audit trail.

## Solution

A sidebar that lives inside the Google Sheet. Search by serial number, see device info from both the sheet and SimpleMDM, and wipe or lock — all without leaving the spreadsheet.

**3 steps, 1 tool, ~30 seconds per device, with built-in safety checks.**

| | Before | After |
|---|--------|-------|
| Tools needed | Google Sheets + SimpleMDM dashboard | Google Sheets only |
| Steps per wipe | 5+ steps | 3 steps |
| Safety checks | None | Automatic — blocks unsafe wipes |
| Sheet updates | Manual | Automatic with timestamps |
| Audit trail | Inconsistent | Every action logged |
| Error risk | High | Low — data verified before action |

---

## Features

- **Search by serial number** — pulls data from both the spreadsheet and SimpleMDM API
- **Device card** — shows Assigned To, Status, Ownership, Model, Enrollment, Last Seen
- **Safety indicators** — green/red badges show whether it's safe to wipe
- **Wipe button** — disabled (greyed out) when safety checks fail; enabled only when safe
- **Lock button** — send a remote lock command
- **Auto-updates** — Status and Notes columns update automatically after actions
- **API key management** — store SimpleMDM API key securely in Script Properties

### Safety Checks (Wipe)

| Condition | Result |
|-----------|--------|
| Device not in spreadsheet | BLOCKED |
| Status is "Assigned" | BLOCKED |
| Status is "Available" | BLOCKED |
| Ownership is "Donated" | BLOCKED |
| Status is "Returned" or "Locked" | ALLOWED |
| Not enrolled in SimpleMDM | WARNING shown |

---

## Setup

### Prerequisites
- A Google Sheet with a "Distribution Tracker (AFTER)" tab
- Column layout: Label (A), Type (B), Assigned To (C), Serial # (D), Date Assigned (E), Ownership (F), Status (G), Lease End Date (H), Notes (I), Returned (J)
- A SimpleMDM account with API access

### Installation

1. Open your Google Sheet
2. Go to **Extensions → Apps Script**
3. Replace the contents of `Code.gs` (or your existing script file) with everything from [`code_gs.js`](code_gs.js)
4. Click the **+** next to "Files" → select **HTML** → name it `Sidebar` (not `Sidebar.html` — Apps Script adds the extension)
5. Paste the contents of [`sidebar.html`](sidebar.html) into the new file
6. Save both files (Ctrl+S)
7. Close the Apps Script editor
8. **Reload the spreadsheet**
9. Click **Laptop MDM** in the menu bar → **Open Sidebar**
10. Paste your SimpleMDM API key when prompted (find it in SimpleMDM → Settings → API)

### First-Time Authorization
The first time you open the sidebar, Google may ask for permissions. If the sidebar appears blank:
1. Go back to the Apps Script editor
2. Select `getApiKey` from the function dropdown
3. Click **Run** — this triggers the authorization prompt
4. Accept the permissions
5. Reload the spreadsheet and try again

---

## Files

| File | Description |
|------|-------------|
| `code_gs.js` | Full Apps Script code — paste into Code.gs in the Apps Script editor |
| `sidebar.html` | Sidebar UI (HTML/CSS/JS) — create as an HTML file in Apps Script |
| `read_sheet.py` | Utility script for reading sheet data via Google Sheets API (Python) |
| `demo_presentation.md` | Demo presentation with before/after user journey |

---

## Architecture

```
┌─────────────────────────────────────┐
│         Google Sheets UI            │
│  ┌───────────────────────────────┐  │
│  │      Sidebar (HTML/JS)       │  │
│  │  - Search by serial          │  │
│  │  - Display device info       │  │
│  │  - Safety indicators         │  │
│  │  - Wipe / Lock buttons       │  │
│  └──────────┬────────────────────┘  │
│             │ google.script.run      │
│  ┌──────────▼────────────────────┐  │
│  │    Apps Script (Code.gs)      │  │
│  │  - searchDevice()             │  │
│  │  - getSheetData()             │  │
│  │  - wipeDevice()               │  │
│  │  - lockDevice()               │  │
│  └──────┬───────────┬────────────┘  │
│         │           │               │
└─────────┼───────────┼───────────────┘
          │           │
    UrlFetchApp   SpreadsheetApp
          │           │
          ▼           ▼
   ┌──────────┐  ┌──────────┐
   │ SimpleMDM│  │  Sheet   │
   │   API    │  │  Data    │
   └──────────┘  └──────────┘
```

---

## API Reference

The sidebar uses these SimpleMDM API endpoints:

| Action | Method | Endpoint |
|--------|--------|----------|
| Search devices | GET | `/api/v1/devices?search={serial}` |
| Wipe device | POST | `/api/v1/devices/{id}/wipe` |
| Lock device | POST | `/api/v1/devices/{id}/lock` |

Auth: HTTP Basic with API key as username, empty password.

---

## Built With
- Google Apps Script
- SimpleMDM API
- HTML/CSS/JS (sidebar UI)
