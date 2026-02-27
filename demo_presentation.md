# SimpleMDM Sidebar Integration — Demo Presentation

---

## The Problem

Victoria manages 250+ laptops for Pursuit using a Google Sheet and SimpleMDM. When a staff member or fellow leaves the program, she needs to remotely wipe their laptop. Today that process looks like this:

---

## User Journey: BEFORE

### Steps to wipe a single laptop:

```
1. Open Google Sheet
   → Find the person's row
   → Copy the serial number from column D

2. Open a new browser tab
   → Go to simplemdm.com
   → Log in with credentials

3. Navigate to Devices
   → Paste serial number into search
   → Click on the device
   → Verify it's the right one

4. Click "Wipe Device"
   → Confirm the wipe

5. Go back to the Google Sheet tab
   → Find the row again
   → Manually update Status to "Locked" or "Returned"
   → Add a note with the date

6. Repeat for every device that needs wiping
```

### Pain Points
- **5+ steps across 2 different tools** for a single wipe
- **Context switching** — constantly flipping between Sheets and SimpleMDM
- **Copy-paste errors** — wrong serial number = wiping the wrong device
- **No safety checks** — SimpleMDM doesn't know if a device is still assigned
- **Manual bookkeeping** — must remember to update the sheet after every action
- **No audit trail** — easy to forget to log what happened and when

> "This sounds so annoying because none of this data is organized."
> — Stef (Engineering Lead)

---

## User Journey: AFTER

### Steps to wipe a single laptop:

```
1. Open Google Sheet
   → Click "Laptop MDM" in the menu bar
   → Click "Open Sidebar"

2. Type the serial number → Click "Search"
   → See device info from BOTH the sheet AND SimpleMDM
   → Safety indicators show if it's safe to wipe

3. Click "Wipe Device" → Confirm
   → Sheet auto-updates Status and Notes
   → Done.
```

### What Changed
- **3 steps, 1 tool** — everything happens inside Google Sheets
- **No context switching** — sidebar lives right next to the data
- **Built-in safety checks** — blocks wipe if device is still assigned, donated, or not in the sheet
- **Auto-updates the sheet** — Status changes to "Locked", Notes get timestamped automatically
- **Clear audit trail** — every action is logged with a date

---

## Safety Checks Built In

| Check | What It Does |
|-------|-------------|
| Not in spreadsheet | Wipe BLOCKED — can't wipe untracked devices |
| Status is "Assigned" | Wipe BLOCKED — device is still in use |
| Status is "Available" | Wipe BLOCKED — update status first |
| Ownership is "Donated" | Wipe BLOCKED — donated devices protected |
| Status is "Returned" | Wipe ENABLED — safe to proceed |
| Status is "Locked" | Wipe ENABLED — already secured |
| Not enrolled in MDM | WARNING shown — command may not reach device |

Victoria sees green/red indicators before she can even click the button. If it's not safe, the Wipe button is greyed out and she can see exactly why.

---

## Live Demo Flow

### 1. Open the sidebar
- Show the "Laptop MDM" menu in the menu bar
- Click "Open Sidebar"

### 2. Search for a device
- Type a serial number (e.g., `C02D17WVML7J`)
- Click Search
- Point out the two info sections:
  - **Spreadsheet Info** — Assigned To, Status, Ownership, Type
  - **SimpleMDM Info** — Device Name, Model, Enrollment, Last Seen

### 3. Show safety checks
- Search for a device with Status "Assigned" → Wipe button is disabled, red indicator explains why
- Search for a device with Status "Returned" → Wipe button is enabled, green indicator confirms safe

### 4. Wipe a test device
- Click "Wipe Device"
- Confirmation dialog appears: "Are you sure? This cannot be undone."
- Click "Wipe"
- Show the success message
- Scroll to the row in the sheet — Status changed to "Locked", Notes updated with timestamp

### 5. Show the Lock feature
- Search for another device
- Click "Lock Device" — sends lock command, adds note to sheet

---

## Side-by-Side Comparison

| | Before | After |
|---|--------|-------|
| **Tools needed** | Google Sheets + SimpleMDM dashboard | Google Sheets only |
| **Steps per wipe** | 5+ steps | 3 steps |
| **Safety checks** | None — manual judgment | Automatic — blocks unsafe wipes |
| **Sheet updates** | Manual — easy to forget | Automatic — instant |
| **Audit trail** | Inconsistent | Every action logged with date |
| **Error risk** | High — wrong serial, wrong device | Low — data shown before action |
| **Time per device** | ~3-5 minutes | ~30 seconds |

---

## Technical Architecture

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

## What's Next (Future Improvements)

- **Bulk operations** — select multiple serials, wipe all at once
- **Webhook listener** — SimpleMDM confirms wipe complete → auto-update Status to "Wiped"
- **Assignment workflow** — assign a laptop to a new person directly from the sidebar
- **Dashboard tab** — summary view of all devices by status (Assigned, Returned, Available)

---

> "If you could do it immediately, that's a useful thing. That's automated instead of this process."
> — Stef
