# CheckPrint Pro — Setup & Deployment Guide
## The Station Payroll System

---

## STEP 1: Create Your Firebase Project

1. Go to **https://console.firebase.google.com**
2. Click **"Add project"** → Name it `checkprint-pro-station`
3. Disable Google Analytics (not needed) → **Create project**

---

## STEP 2: Enable Firestore Database

1. In Firebase Console → left sidebar → **Firestore Database**
2. Click **"Create database"**
3. Choose **"Start in production mode"**
4. Select region: **us-east1** (closest to Alabama/Georgia)
5. Click **Done**

---

## STEP 3: Enable Google Authentication

1. Left sidebar → **Authentication** → **Get started**
2. Click **Sign-in method** tab
3. Click **Google** → Enable → set your Gmail as support email → **Save**
4. Go to **Users** tab → **Add user** → add your Gmail address

---

## STEP 4: Register the Web App & Get Config

1. In Firebase Console → ⚙️ Project Settings (gear icon)
2. Scroll down to **"Your apps"** → Click **</>** (Web app)
3. Name it `checkprint-pro` → Click **Register app**
4. **COPY the firebaseConfig object** — you'll need it in Step 6

---

## STEP 5: Install Firebase CLI

Open your Terminal (Mac/Linux) or Command Prompt (Windows):

```bash
npm install -g firebase-tools
firebase login
```

This opens a browser to sign in with the same Google account.

---

## STEP 6: Configure the App

Open the file: `public/js/config.js`

Replace the placeholder values with your actual Firebase config:

```javascript
const FIREBASE_CONFIG = {
  apiKey:            "AIzaSy...",           // ← paste from Firebase
  authDomain:        "checkprint-pro-station.firebaseapp.com",
  projectId:         "checkprint-pro-station",
  storageBucket:     "checkprint-pro-station.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123456789:web:abc..."
};
```

---

## STEP 7: Deploy to Firebase Hosting

In your terminal, navigate to the app folder:

```bash
cd /path/to/payroll-app
firebase init
```

When prompted:
- Select **Hosting** (space bar to select, enter to confirm)
- Select your Firebase project `checkprint-pro-station`
- Public directory: **public**
- Single-page app: **Yes**
- Don't overwrite index.html: **No**

Then deploy:

```bash
firebase deploy
```

Your app will be live at: `https://checkprint-pro-station.web.app`

---

## STEP 8: Configure Firestore Security Rules

1. Firebase Console → **Firestore Database** → **Rules** tab
2. Copy/paste the contents of `firestore.rules` file
3. Click **Publish**

---

## STEP 9: First Run Setup

1. Open your app URL
2. Sign in with Google
3. Navigate to **Settings** and fill in:
   - ✅ Company name & address
   - ✅ Bank name, routing number, account number
   - ✅ Fraction code (from your checks)
   - ✅ Starting check number
   - ✅ Authorized signatory name
   - ✅ EIN (for W-2 prep)
4. Click **Save All Settings**

---

## WORKFLOW: Processing a Payroll Run

1. Download payroll PDF from **7shifts** (Reports → Payroll)
2. Open CheckPrint Pro → **Print Checks**
3. Upload the PDF — each page auto-parses as one employee
4. Preview all checks, verify amounts
5. Click **Print All Checks** → loads in print window → Cmd+P
6. After printing, click **Save & Commit Run**
   - This saves all checks to the register
   - Updates YTD totals for each employee
   - Reserves check numbers so they never repeat

---

## LOCAL DEVELOPMENT (optional)

To run locally without deploying:

```bash
firebase serve
```

App runs at: `http://localhost:5000`

---

## FILE STRUCTURE

```
payroll-app/
├── firebase.json          # Hosting config
├── firestore.rules        # Database security
├── SETUP.md               # This file
└── public/
    ├── index.html         # App shell
    ├── css/
    │   └── app.css        # All styles
    └── js/
        ├── config.js      # ← YOUR FIREBASE CONFIG GOES HERE
        ├── auth.js        # Google sign-in
        ├── db.js          # Firestore operations
        ├── parser.js      # PDF parsing
        ├── check-renderer.js  # Check HTML generation
        ├── app.js         # Navigation & utilities
        └── pages/
            ├── dashboard.js
            ├── print.js
            ├── register.js
            ├── employees.js
            ├── ytd.js
            ├── settings.js
            └── audit.js
```

---

## FIRESTORE COLLECTIONS

| Collection     | Description                              |
|---------------|------------------------------------------|
| `settings`    | Company & bank config                    |
| `employees`   | Employee profiles + YTD totals           |
| `checks`      | Every check ever printed                 |
| `payrollRuns` | Batch payroll run records                |
| `auditLog`    | All actions (print, void, login, etc.)   |

---

## SUPPORT & TROUBLESHOOTING

**"Permission denied" errors** → Check Firestore security rules are published

**Google sign-in not working** → Make sure your Gmail is in Authentication → Users

**Check numbers duplicating** → Never manually edit `settings.nextCheckNum` — let the app manage it

**PDF not parsing correctly** → The parser is tuned for 7shifts payroll format; other PDF formats may need adjustment in `public/js/parser.js`
