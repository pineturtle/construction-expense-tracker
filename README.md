# 🏗️ Construction Expense Tracker

A bilingual (English / தமிழ்) web app for tracking all money spent on a house construction project — materials, builder payments, loan releases, fees, and advances to a site helper. Built entirely on Google Sheets + Google Apps Script: **free to run, no server needed, works on any phone or laptop.**

---

## 📋 What it tracks

| Type | Examples |
|------|---------|
| **Material purchases** | Cement, steel, bricks, sand, tiles, paint — 110+ items catalogued |
| **Other payments** | Builder / contractor, loan fees, documentation, registration, approvals, utility connections |
| **Bank loan releases** | Each tranche — gross released, fees deducted, net received |
| **Advances to site helper** | Money given to Dad, what he spent, what's left with him |

---

## 🖥️ Architecture

```
Google Sheet  ←→  Google Apps Script (backend + hosts the app)
                          ↕
                    Index.html (frontend, served to browser)
```

- **Database:** Google Sheets (5 tabs — Expenses, Transfers, Loan, Other, Lists)
- **Backend:** Google Apps Script (`Code.gs`) — reads/writes the sheet, serves the HTML, handles receipt uploads to Google Drive
- **Frontend:** Single `Index.html` file — responsive, works on mobile and desktop
- **No hosting cost:** Apps Script serves the app for free under Google's quota
- **Receipt storage:** Google Drive folder ("Construction Receipts") — auto-created

---

## 📁 Files

| File | Purpose |
|------|---------|
| `Code.gs` | Apps Script backend — all server functions |
| `Index.html` | Complete frontend — UI, forms, charts, logic |
| `SETUP_GUIDE.md` | Step-by-step deployment instructions |
| `README.md` | This file |

---

## 🗄️ Sheet structure

| Tab | Columns |
|-----|---------|
| **Expenses** | ID, Date, Floor, Category, Material, Type, Quantity, Unit, Rate, PaidBy, Amount, Vendor, Bill, Notes, ReceiptURL, LoggedBy, Timestamp |
| **Transfers** | ID, Date, Amount, Method, Note, LoggedBy, Timestamp |
| **Loan** | ID, Date, Gross, Fee, Net, Note, Timestamp |
| **Other** | ID, Date, Category, Payee, Amount, PaidBy, PaidFrom, Bill, Notes, ReceiptURL, LoggedBy, Timestamp |
| **Lists** | ID, Kind, Value, Extra, Hidden, Timestamp |

The `Lists` tab stores custom and hidden items for all dropdowns (categories, materials, floors, payment methods).

---

## 🚀 Fresh deployment (first time)

### 1 — Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) → create a new blank sheet
2. Name it **"Construction Tracker"** (or anything you like)
3. Note the Sheet ID from the URL: `https://docs.google.com/spreadsheets/d/`**`SHEET_ID`**`/edit`

### 2 — Open Apps Script

1. In the sheet: **Extensions → Apps Script**
2. Delete any existing code in `Code.gs`
3. Paste the full contents of `Code.gs` from this repo
4. Click the **save icon 💾**

### 3 — Add the HTML file

1. In Apps Script: click **+** next to Files → **HTML**
2. Name it exactly **`Index`** (no extension — Apps Script adds `.html` automatically)
3. Delete the default content, paste the full contents of `Index.html` from this repo
4. Click the **save icon 💾**

### 4 — Run setupSheet

1. In the toolbar, click the function dropdown (may say `doGet` or `myFunction`)
2. Select **`setupSheet`**
3. Click **▶ Run**
4. A permissions dialog will appear → **Review permissions → select your Google account → Advanced → Go to (project name) → Allow**
5. Wait for "Execution completed" in the log
6. Switch back to your Google Sheet — you should now see 5 tabs: **Expenses, Transfers, Loan, Other, Lists**

### 5 — Deploy as web app

1. In Apps Script: **Deploy → New deployment**
2. Click the gear ⚙ next to "Select type" → **Web app**
3. Set:
   - **Description:** `v1` (or anything)
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**
5. Copy the **Web app URL** — it ends in `/exec`

### 6 — Add to home screen (recommended)

On Android: open the URL in Chrome incognito → three-dot menu → **Add to Home screen**
On iPhone: open in Safari → Share → **Add to Home Screen**

---

## 🔄 Upgrading (updating an existing deployment)

1. Replace `Code.gs` and/or `Index.html` content with the new versions
2. If new sheet tabs or columns were added, run **`setupSheet`** once (it never deletes existing data)
3. **Deploy → Manage deployments → ✏ (edit) → Version: New version → Deploy**
4. The URL stays the same — no need to reshare the link

---

## ✨ Features

**Dashboard**
- Cash in hand (loan received minus loan-funded spending)
- Total spent breakdown — materials, builder, fees
- Loan panel — sanctioned, released gross, fees, net received, usage bar
- Dad's account mini-summary
- Recent entries

**Add tab**
- Material purchase form — 110+ item picker, brand/grade suggestions, quantity, rate, floor, who paid, receipt photo
- Advance to site helper — amount, payment method, date
- Bank loan release — gross, fees deducted, net auto-calculated
- Other payment — category, payee, paid from (loan funds / own money), who paid, receipt photo

**Ledger**
- Materials and Other payments toggle
- Filter by floor, payer, or search text
- Edit (✎) and delete (✕) every entry

**Dad tab**
- Full account of money given, spent, balance, amount to reimburse

**Summary**
- Monthly spend bar chart
- Material quantities with average rate per unit
- Spend by category and floor
- Other payments by type
- CSV export for all three ledgers

**Manage lists (⚙ → Manage)**
- Add custom categories, materials, floors, payment methods
- Rename any item — including built-in ones (migrates existing entries automatically)
- Hide built-in items you don't use
- Restore hidden items any time

**Bilingual**
- Full English / தமிழ் toggle on every screen

---

## 💡 Design decisions

**"Paid from: Loan funds / Own money"** on Other payments — pre-loan fees (documentation, approval) paid from pocket don't distort the loan cash-in-hand figure. Only loan-funded spending counts against the released amount.

**Custom lists sync through the sheet** — the Lists tab stores your additions and hidden items, so customisations persist across devices.

**Receipt photos** — compressed to ≤1280px JPEG before upload, stored in a Google Drive folder called "Construction Receipts," linked from the sheet row.

**Demo mode** — double-clicking `Index.html` locally opens the app in demo mode (localStorage only, no sheet needed). Useful for testing before deploying.

---

## 🔒 Access & sharing

- Deployed with **Execute as: Me** + **Who has access: Anyone**
- The script always runs under the owner's Google account — helpers never need sheet access
- The `/exec` URL acts as the password — keep it private, only share with trusted people
- Known issue: opening the `/exec` URL in a standard browser tab while signed into a Google account that isn't the owner may show "unable to open" — use incognito mode or add a home screen shortcut from incognito as a workaround

---

## 🏠 Project context

Built for tracking the construction of a 3-storey house on Lakshmi Talkies Road, Shenoy Nagar, Chennai — financed by a ₹90,00,000 bank loan released in tranches. The `LOAN_AMOUNT` constant in `Code.gs` can be changed to match any project budget.

---

## 📞 Loan details (update as needed)

| Field | Value |
|-------|-------|
| Sanctioned amount | ₹90,00,000 |
| First tranche (gross) | ₹9,00,000 |
| Documentation fee | ₹17,700 |
| First tranche (net) | ₹8,82,300 |

---

*Built with Google Apps Script + vanilla JavaScript. No external dependencies, no monthly fees, no server maintenance.*
