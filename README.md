# Amigos Snack — Point of Sale System

A complete desktop POS system built for **Amigos Snack** restaurant. Modern, touchscreen-friendly, and production-ready.

## Features

- **Sales Screen** — Large product buttons, 8 categories, dual currency (USD + L.L)
- **Product Customization** — Remove ingredients, add extras with auto price update
- **Dual Currency** — Default 1 USD = 90,000 L.L, admin-editable exchange rate
- **Product Management** — Add/edit/delete products with cost, selling price, ingredients
- **Inventory Tracking** — Auto-deduct on sale, low stock alerts
- **Reports** — Daily summary, end-of-day, profit, cost reports
- **PDF & Excel Export** — Printable reports
- **Thermal Receipt Printing** — Full receipt with customizations
- **Customer Management** — Loyalty points (1 point per $1)
- **User Roles** — Admin, Manager, Cashier
- **Order Types** — Dine-in, Takeaway, Delivery
- **Table Management** — 12 tables, occupied/available status
- **Expenses** — Track rent, salaries, etc. affecting profit
- **Analytics Dashboard** — Today's sales, monthly profit, top products
- **Backup & Restore** — Manual database backup
- **Dark & Light Mode**

## Tech Stack

- **Electron** — Desktop app
- **React + TypeScript** — UI
- **SQLite** (better-sqlite3) — Local offline database
- **Tailwind CSS** — Modern styling
- **Zustand** — State management

## Getting Started

### Prerequisites

- Node.js 20+ 
- npm
- On Windows, keep Node.js current enough to use the bundled `better-sqlite3` binaries.

### Install & Run

```bash
cd Desktop/amigos-pos
npm install
npm run electron:dev
```

For a client, you do not need to open CMD and type the commands every time. After setup, they can double-click [Launch Amigos POS.vbs](Launch%20Amigos%20POS.vbs) from the project folder to open the app without a terminal window, or run the packaged installer from the `release/` folder if you build one.

If installation still asks for Python, update Node.js to a current 20+ release before retrying. The SQLite driver used by this app relies on native binaries that are published for current Node and Electron runtimes.

### Build for Production

```bash
npm run electron:build
```

The installer will be in the `release/` folder.

## Default Login Credentials

| Role    | Username | Password    |
|---------|----------|-------------|
| Admin   | admin    | admin123    |
| Manager | manager  | manager123  |
| Cashier | cashier  | cashier123  |

## User Roles

| Role    | Access                                              |
|---------|-----------------------------------------------------|
| Admin   | Full access to all features                         |
| Manager | Sales, Reports, Expenses, Customers, Tables, Analytics |
| Cashier | Sales screen only                                   |

## Exchange Rate

Go to **Settings → Exchange Rate** to update. All prices update automatically across the system.

## Database

SQLite database is stored in the Electron user data folder and works fully offline.

## License

MIT
