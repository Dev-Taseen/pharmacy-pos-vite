import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { createLocalStorageAdapter } from "./storage/localStorageAdapter.js";
import { createFirebaseStorage, isFirebaseConfigured } from "./storage/firebaseAdapter.js";

/**
 * The app talks to `window.storage` for persistence. Which adapter backs
 * that depends on whether you've added Firebase project credentials to a
 * `.env` file (see `.env.example`):
 *
 *  - No .env / no Firebase config  -> localStorage (this device only)
 *  - Firebase config present        -> Firestore (synced across every
 *                                       computer/terminal that runs this app)
 *
 * See README.md for step-by-step instructions to set up a free Firebase
 * project if you want multi-terminal sync.
 */
if (isFirebaseConfigured) {
  window.storage = createFirebaseStorage();
  console.info("[Pharmacy POS] Connected to Firebase — data syncs across every terminal.");
} else {
  window.storage = createLocalStorageAdapter();
  console.info("[Pharmacy POS] Using local browser storage only (this device). Add Firebase config in .env to sync across terminals — see README.md.");
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
