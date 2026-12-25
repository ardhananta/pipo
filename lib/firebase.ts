import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

// Konfigurasi Firebase project PipoSwoosh
export const firebaseConfig = {
  apiKey: "AIzaSyBjpMM5YJ24UKQY5oEwHeh1fVWk8QXyMx8",
  authDomain: "piposwoosh.firebaseapp.com",
  databaseURL:
    "https://piposwoosh-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "piposwoosh",
  storageBucket: "piposwoosh.firebasestorage.app",
  messagingSenderId: "1037697832526",
  appId: "1:1037697832526:web:e2967b80944ed6bef5551f",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);

export { app, auth, database };
