# LeadPulse CRM — Lead Management & Sales Dashboard

A stylish, responsive Lead Management web application built with **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Lucide Icons** — designed to work smoothly across **Windows desktops, laptops, tablets, and mobile phones** of every screen resolution.

## Key Features

- **Dashboard (Initial Page)**
  - KPI cards for **Total Closed Sales**, **Conversion Rate**, **Total Leads (New vs Upsell)**, **Active Pipeline Value**, **Monthly Closing Goal progress**, and **Total Employee Reach**.
  - **Month-wise Leads & Closing** interactive chart with toggle between **Deals Count** (with Conversion % trend line) and **Sales Value** (Pipeline vs Closed Sales area chart).
  - **Sales Mix Donut Chart** (`New Client` vs `Upselling` leads & revenue share).
  - **Sales Conversion Funnel** from enquiry to Closed Won with step-by-step conversion percentages.
  - **Top High-Value Clients** and **Recent Leads Activity** with instant click-to-call and mark-as-won actions.
  - Dynamic **Time Range** (`6M`, `12M`, `All`) and **Lead Type** (`All`, `New`, `Upsell`) filters.

- **Quick Menus for New Lead Entry**
  - Always-accessible **Quick Lead** split button in the top header (`New Client Lead`, `Upselling Opportunity`, `Export CSV`).
  - **Quick Menu** bar on the Dashboard.
  - Mobile **Floating Action Button (`+`)**.
  - Keyboard shortcut: press **`N`** anywhere to add a lead instantly.
  - Complete lead form with:
    - **Client Name**
    - **Lead Type** (`New` / `Upselling`)
    - **Employee Count** (with quick preset buttons)
    - **Approximate Cost** (live formatted currency preview)
    - **Point of Contact Person**
    - **Contact Number** (click-to-call & WhatsApp shortcuts)
    - **Remark / Notes**
    - Plus Pipeline Stage, Lead Date, Closing Date, and optional Email.

- **Leads Directory**
  - Searchable, filterable, sortable table on Windows/desktop and touch-friendly card grid on mobile.
  - Inline stage updates, click-to-call, WhatsApp shortcut, duplicate, edit, delete, and CSV export.

- **Sales Pipeline Board (Kanban)**
  - Drag-and-drop deals across stages on desktop or use quick stage selectors on mobile.

- **Monthly Performance Reports**
  - Stacked revenue chart (`New` vs `Upselling`) + full Month-wise summary sheet with CSV export and Print support.

- **Mobile & Desktop Ready**
  - Collapsible sidebar on desktop, bottom navigation bar + FAB on mobile.
  - Light & Dark themes, currency switcher (`INR ₹`, `USD $`, `EUR €`), and offline-friendly `localStorage` persistence with JSON backup/restore.
  - PWA manifest included so you can install it directly on Android, iOS, or Windows (Chrome/Edge).

## Run Locally

```bash
npm install
npm run dev
```

To access it from your **mobile phone on the same Wi-Fi network**, Vite runs with `host: true`, so open the `Network:` URL printed in your terminal (e.g., `http://192.168.x.x:5173`) on your phone browser.

## Build for Production

```bash
npm run build
npm run preview
```
