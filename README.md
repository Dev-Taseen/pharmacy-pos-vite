# MediCare Pharmacy — POS & Management System

A complete pharmacy point-of-sale and management app: billing with barcode
scanning, multi-bill tabs, pending/held bills, offline-aware checkout,
product & MRP management, inventory with expiry/low-stock alerts, purchase
orders, customer ledgers with dues, business reports, and role-based access
(Admin / Pharmacist / Cashier).

## Requirements

- Node.js 18 or newer (includes npm) — https://nodejs.org

## Run it locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Build for production

```bash
npm run build
npm run preview   # serve the production build locally to check it
```

The build output goes to `dist/` — deploy that folder anywhere static
files can be hosted.

---

## Syncing data across multiple computers / POS terminals

By default the app stores everything in this browser's localStorage, so
each computer has its own separate data. To make every terminal share the
same live data (products, stock, bills, customers, etc.), connect a free
Firebase Firestore project — no paid plan needed, and no server to run
yourself.

### 1. Create a free Firebase project

1. Go to https://console.firebase.google.com and sign in with a Google account.
2. Click "Add project", give it a name (e.g. medicare-pharmacy), and finish
   the wizard (you can disable Google Analytics, it's not needed).
3. In the left sidebar, go to Build -> Firestore Database -> Create database.
   - Choose a location close to you.
   - Start in "test mode" to begin with (fastest way to get running — see
     the security note below).
4. In the left sidebar, click the gear icon -> Project settings. Under
   "Your apps", click the "</>" (web) icon to register a new web app (any
   nickname is fine).
5. Firebase will show you a config object like this — you'll need these
   values:
   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "medicare-pharmacy.firebaseapp.com",
     projectId: "medicare-pharmacy",
     storageBucket: "medicare-pharmacy.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abc123",
   };
   ```

### 2. Add the config to this project

1. Copy `.env.example` to a new file named `.env` in the project root.
2. Paste in the matching values:
   ```
   VITE_FIREBASE_API_KEY=AIza...
   VITE_FIREBASE_AUTH_DOMAIN=medicare-pharmacy.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=medicare-pharmacy
   VITE_FIREBASE_STORAGE_BUCKET=medicare-pharmacy.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
   VITE_FIREBASE_APP_ID=1:1234567890:web:abc123
   ```
3. Restart `npm run dev` if it was already running.

That's it — the app automatically detects the Firebase config and switches
from localStorage to Firestore. Open the app on a second computer (same
`.env`, or the deployed URL — see below) and it will read/write the exact
same data, with live updates pushed to every open terminal.

### Securing your data (important before real use)

Test mode leaves your database open to anyone with the project ID. Before
using this with real data, go to Firestore Database -> Rules and replace
the default rule with something like:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /pharmacy_kv/{docId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

That requires users to be signed in via Firebase Authentication before
reading/writing data. Setting up full staff logins with Firebase Auth is a
bigger step than this starter includes — if you'd like, I can help wire
that up too (it would replace the current "click a name to log in" demo
login with real per-staff passwords, which is worth doing before this
handles real patient/financial data).

### Free tier limits

Firestore's free "Spark" plan includes roughly 50,000 reads, 20,000
writes, and 1GB storage per day at no cost — comfortably enough for a
single pharmacy's daily billing volume. No credit card is required to
stay on this plan.

---

## Deploying the app for free (so terminals don't need npm run dev)

Once it's built, you can host the static site for free with any of these
— all have generous free tiers and deploy straight from a GitHub repo:

- Vercel (vercel.com) — import the GitHub repo, it auto-detects Vite, done.
- Netlify (netlify.com) — same idea; set build command `npm run build`,
  publish directory `dist`.
- GitHub Pages (pages.github.com) — works too, but needs an extra `base`
  setting in `vite.config.js` matching your repo name, and a manual/CI
  build step since it only serves static files.

For any of these, remember to add your VITE_FIREBASE_* values as
environment variables in that platform's project settings (not committed
to the repo) so the deployed build can connect to Firestore.

---

## How data flows

- `src/storage/localStorageAdapter.js` — default, single-device storage.
- `src/storage/firebaseAdapter.js` — optional, cross-device Firestore
  storage, auto-selected when `.env` has Firebase config.
- `src/main.jsx` — picks whichever adapter applies and assigns it to
  `window.storage`.
- `src/App.jsx` — the whole app; it only ever calls
  `window.storage.get/set/subscribe`, so it doesn't need to know which
  backend is active.

## Logging in

| Name          | Role        | Can access                                              |
|---------------|-------------|------------------------------------------------------------|
| Rahul Sharma  | Admin       | Everything, including staff management                     |
| Priya Verma   | Pharmacist  | POS, Products, Inventory, Purchases, Customers, Reports     |
| Aman Khan     | Cashier     | POS and Customers only                                      |

No password is required in this demo login — click a card to sign in. Add
more staff from Staff & roles once signed in as Admin.

## Tech stack

- React 18
- Tailwind CSS
- lucide-react (icons)
- Recharts (charts)
- Firebase Firestore (optional, for multi-terminal sync)
