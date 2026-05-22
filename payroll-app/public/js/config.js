// ═══════════════════════════════════════════════
//  CheckPrint Pro — Firebase Configuration
//  The Station Payroll System
//
//  SETUP INSTRUCTIONS:
//  1. Go to https://console.firebase.google.com
//  2. Create a new project called "checkprint-pro" (or similar)
//  3. Enable Firestore Database (start in production mode)
//  4. Enable Authentication → Google sign-in provider
//  5. Register a Web App and copy the config below
//  6. Replace the placeholder values with your actual config
//  7. Add your Gmail to Authentication → Authorized Users
// ═══════════════════════════════════════════════

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDaeCAfXexQ7zYxhDDejqjvSVQR8hrvPqE",
  authDomain: "checkprint-pro-station.firebaseapp.com",
  projectId: "checkprint-pro-station",
  storageBucket: "checkprint-pro-station.firebasestorage.app",
  messagingSenderId: "912413466047",
  appId: "1:912413466047:web:ff6b4aad793682875b950a"
};

// ── Initialize Firebase ──
firebase.initializeApp(FIREBASE_CONFIG);
const auth = firebase.auth();
const db = firebase.firestore();
const googleProvider = new firebase.auth.GoogleAuthProvider();

// ── PDF.js worker ──
pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// ── App-wide constants ──
const APP_VERSION = '1.0.0';
const TAX_YEAR = new Date().getFullYear();
