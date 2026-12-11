// Firebase web config. The real API key is NOT committed.
//  - Local dev : copy js/firebase-key.local.example.js -> js/firebase-key.local.js (gitignored) and fill it in.
//  - Deploy    : the GitHub Actions workflow injects the key from the FIREBASE_API_KEY repo secret.
let local = {};
try {
  ({ default: local } = await import("./firebase-key.local.js"));
} catch {
  // no local file: fall back to the placeholder below
}
if (typeof local === "string") local = { apiKey: local };

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "studyypt-1fa01.firebaseapp.com",
  projectId: "studyypt-1fa01",
  storageBucket: "studyypt-1fa01.appspot.com",
  messagingSenderId: "366344997103",
  appId: "1:366344997103:web:2021dd4fab722caf2b331a",
  measurementId: "G-8L0G02Q5WE",
  ...local
};

export const appId = "studyypt-1fa01";
