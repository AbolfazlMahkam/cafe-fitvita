# FITVITA Google Apps Script API

This folder contains the Google Apps Script backend for the FITVITA static site.

## Files

- `Code.gs` — Web App API (doGet/doPost) and sheet helpers.
- `appsscript.json` — Apps Script manifest.
- `README.md` — Setup and deployment notes.

## Spreadsheet structure

Create a Google Spreadsheet with **three sheets** (exact names):

### 1) `Categories`
| column | type | notes |
|---|---|---|
| `id` | string | Stable ID (e.g. `cat_...`). Primary key. |
| `name` | string | Persian display name. |
| `slug` | string | URL/key-friendly slug. |
| `sort_order` | integer | Display order (ascending). |
| `is_active` | boolean | `TRUE`/`FALSE`. Public menu reads active only. |
| `theme_color` | string | `cream`, `green`, or `espresso` (also accepts hex). Maps to menu paper tone. |

### 2) `Products`
| column | type | notes |
|---|---|---|
| `id` | string | Stable ID (e.g. `prd_...`). Primary key. |
| `category_id` | string | Must match `Categories.id`. |
| `name` | string | Persian product name. |
| `description` | string | Short description. |
| `price` | integer | **Rial, integer only**. |
| `image_url` | string | Public image URL (Google Drive/public CDN). |
| `is_available` | boolean | `TRUE`/`FALSE`. |
| `sort_order` | integer | Optional/manual order (public menu still sorts alphabetically by Persian name). |
| `created_at` | ISO string | Set by API. |
| `updated_at` | ISO string | Set by API. |

### 3) `Settings`
| column | type | notes |
|---|---|---|
| `key` | string | Setting key (e.g. `cafe_name`). |
| `value` | string | Setting value. |

Suggested settings keys: `cafe_name`, `tagline`, `phone`, `instagram`.

## Setup

1. Create a new Google Spreadsheet.
2. Create the 3 sheets named exactly: `Categories`, `Products`, `Settings`.
3. In Google Drive, create a folder for product images (optional for now). Use public/shareable URLs in `image_url`.
4. Open https://script.google.com and create a new Apps Script project.
5. Copy `Code.gs` and `appsscript.json` into the project (replace manifest contents).
6. In Apps Script: **Project Settings** → **Script properties** → add:
   - `SPREADSHEET_ID` = your spreadsheet ID (the long ID from the spreadsheet URL).
7. Run `setupSpreadsheet()` once from the editor to create headers/default settings (authorize when prompted).

## Deploy (Web App)

1. In Apps Script click **Deploy** → **New deployment**.
2. Type: **Web app**.
3. Description: `FITVITA API v1` (or similar).
4. Execute as: **Me**.
5. Who has access: **Anyone** (required for GitHub Pages frontend to call it).
6. Deploy and copy the Web App URL (`https://script.google.com/macros/s/.../exec`).
7. Paste that URL into `assets/js/config.js` as `GOOGLE_APPS_SCRIPT_URL`.

After changing Apps Script code later, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.

## API conventions

- Response JSON:
  - success: `{ "ok": true, "data": { ... } }`
  - error: `{ "ok": false, "error": { "code": "...", "message": "...", "status": 400 } }`
- GET actions use query params (`?action=...`).
- POST actions use JSON body: `{ "action": "...", "data": { ... } }`.
- IDs are stable strings; never rely on row numbers.
- Prices are integers in **Rial**.
