# Qty & Proposals Website

Field survey management, cost analysis, vendor purchase orders, and proposal generation — all in one browser-based application.

## Features

- **Field Surveys** — Create and manage site surveys with full details (client info, site specs, environmental conditions, equipment recommendations)
- **Cost Analysis** — Break down costs by Materials, Labor, and Other categories with per-item vendor tracking
- **Vendor Purchases** — Auto-grouped purchase order sheets by vendor, exportable to PDF and Excel (one sheet per vendor)
- **Proposal Generator** — Create client proposals linked to survey data and cost analysis, export as PDF
- **Data Export/Import** — Full JSON backup and restore of all data
- **PDF & Excel Export** — Cost reports, vendor POs, and proposals exportable in both formats
- **Works Offline** — No server needed. Data stored in browser localStorage.
- **Mobile-friendly** — Responsive design works on phones and tablets for field use.

## How to Use

1. Open `index.html` in any modern browser
2. Create a field survey
3. Run cost analysis on the survey
4. Generate vendor purchase orders
5. Create a proposal for the client

## Deployment

**GitHub Pages:** Push to GitHub, enable Pages on the `main` branch — done.

**Any web server:** Just serve the files as-is. No build step required.

## Tech Stack

- Vanilla HTML / CSS / JavaScript (no frameworks, no build tools)
- [jsPDF](https://github.com/parallax/jsPDF) for PDF generation
- [SheetJS](https://sheetjs.com/) for Excel export
- Browser localStorage for data persistence
