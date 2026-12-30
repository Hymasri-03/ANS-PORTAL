# ANS Employee & Management Portal (React)

React + Vite, plain JavaScript. No UI library and no router package.

## Run

```bash
npm install
npm run dev
```

Production build: `npm run build` (output goes to `dist/`).

## Where things are

| Folder | What's in it |
| --- | --- |
| `src/App.jsx` | Picks the page from the URL hash and checks the role may open it |
| `src/pages/` | One component per screen; `index.js` maps routes to pages |
| `src/components/` | Layout, tables, forms, modal, calendar, payslip, globe |
| `src/actions/` | What buttons and forms do: apply leave, approve, run payroll |
| `src/store/engine.js` | Rules for attendance, leave balance, approvals and payroll |
| `src/store/store.js` | Load, save and `commit()`, which every data change goes through |
| `src/data/seed.js` | Sample employees and records |
| `src/data/navigation.js` | Menu items for each role |
| `src/styles/index.css` | All styles, including dark mode and print |

## Before real use

- Data is saved only in this browser (`localStorage`).
- Sign-in is a demo: any password works for the sample emails. See `submitLogin` in `src/actions/session.jsx`.
- Role checks run in the browser only. A backend must enforce them too, above all for salary data.
