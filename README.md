# 🐊 Crocodile Pay — Complete Setup, Graphics & Windows APK Build Guide

**Crocodile Pay** is a single-APK, zero-cost (`₹0`) native Android remote UPI QR payment relay app with a **Neo-Brutalist Cartoon + Native Android Glassmorphism** UI, a dynamic **3D Dagger Edition Virtual Card** personalized for every Croc Holder, **Firebase Email Verification + Password Reset**, and custom **Reanimated + SVG** animations including the **Sad-to-Happy Toyota Fortuner Approval Slider**.

- **Package Name:** `com.devansh.crocodilepay`
- **Architecture:** Single `.apk` shared with everyone (1 verified **Crocodile / Payer** + unlimited **Croc Holders / Card Holders**).
- **Visual Currency Mask:** Displays `$` across every UI screen while executing exact `INR` (`cu=INR`) amounts in Android UPI Intents.

---

## 1. Full-Stack Features Built In

- **Verified Single-Payer Role Locking:** Set `EXPO_PUBLIC_CROCODILE_EMAIL` in `.env` and match it in `firestore.rules`. Only the **email-verified** owner of that inbox unlocks Crocodile Mode; every other verified account is locked to Croc Holder Mode and **auto-pairs** automatically.
- **Complete Auth Lifecycle (₹0):** Email/Password Sign In, Sign Up with Confirm Password & Show/Hide toggle, automatic **Firebase Email Verification** gate (`VerifyEmailScreen` with 60s resend cooldown), and **Forgot Password** reset links (on Sign In and inside Profile).
- **Real-World Resilience:** Global React `ErrorBoundary`, **Manual UPI ID Entry** fallback (`⌨️ Enter UPI ID`) when a shop QR is scratched/unscannable, live **15-minute expiry countdown** pills, **Nudge Crocodile 🔔** button (30s cooldown), **Retry UPI** on failed/pending intents, `AsyncStorage` low-RAM killed-app recovery, and automatic Firestore composite-index fallback.
- **Receipts & Group Settlement:** Tap any transaction in either mode to open a glassmorphic **Chomp Receipt** and share via WhatsApp, or tap **Share Swamp Statement 📊** on the Crocodile dashboard to settle up with your group.

---

## 2. Custom Logos, App Icons & Graphics Replacement Guide

Swap any logo, icon, or card artwork before running `npx expo prebuild`. Keep the exact filenames below:

| Asset Path | Purpose | Recommended Size | Format & Transparency | Design & Safe-Zone Tips |
| :--- | :--- | :--- | :--- | :--- |
| `assets/icon.png` | Main Android launcher icon | **1024 × 1024 px** (`1:1`) | PNG (solid background) | Fill the entire canvas with your background color (`#2ECC71` or `#EBF7EE`) and keep your logo centered with ~10% margin. |
| `assets/adaptive-icon.png` | Android 8+ adaptive foreground icon | **1024 × 1024 px** (`1:1`) | PNG (**transparent background**) | **Crucial:** Keep your logo inside the center **66% safe zone (`676 × 676 px`)** so circular/squircle Android masks never clip it. Background color is in `app.json` (`android.adaptiveIcon.backgroundColor`). |
| `assets/splash-icon.png` | Static native launch logo (before Baby Croc animation) | **1024 × 1024 px** (`1:1`) | PNG (transparent background) | Centered logo/mascot over `#EBF7EE` (`app.json` `expo.splash.backgroundColor`). |
| `assets/dagger-card.png` | **3D Dagger Edition Virtual Card** background artwork | **1024 × 640 px** (`16:10` credit card ratio) | PNG | **Layout Safe Zones:** Top-Left (`CROCODILE PAY`), Top-Right (frosted tier pill), Center-Left (gold EMV chip), Center-Right (`$Volume`), and Bottom Frosted Glass Strip (dynamic **Croc Holder Name** & `SINCE` date). Place your hero dagger/croc graphic slightly right-of-center with rich dark contrast so white & emerald text pops cleanly. |

### Where to Customize Vector Mascots, Avatars & Colors
- **8 Cartoon Avatars:** `src/components/AvatarSvg.tsx`
- **Dancing Baby Crocodile Splash:** `src/components/animations/SplashBabyCroc.tsx`
- **Sad-to-Happy Toyota Fortuner Slider:** `src/components/animations/FortunerSlider.tsx`
- **Victory Chomp Dance & No Chomp Today Modal:** `src/components/animations/PaymentOutcomeModal.tsx`
- **Theme Palettes & Card Skins:** `src/theme/palettes.ts` (`THEME_PALETTES` and `CARD_SKINS`)
- **Card Artwork Opacity:** `src/screens/shared/DaggerCardScreen.tsx` (`imageStyle={{ opacity: 0.42 }}` — raise to `0.65`–`0.85` if your custom art is dark and high-contrast).

> **Important:** After replacing `assets/icon.png`, `assets/adaptive-icon.png`, or `assets/splash-icon.png`, re-run `npx expo prebuild --platform android --clean` so Android regenerates all `mipmap-*` densities.

---

## 3. Prerequisites on Windows 10 / 11

1. **Node.js LTS (v20.x)** — https://nodejs.org/
2. **Java Development Kit (JDK 17)** — Eclipse Temurin 17. Set `JAVA_HOME` in Windows Environment Variables.
3. **Android Studio** — Install **Android SDK Platform 35**, **Android SDK Build-Tools 35.0.0**, and **Android SDK Platform-Tools**. Set `ANDROID_HOME` to `C:\Users\<YourUser>\AppData\Local\Android\Sdk` and add `%ANDROID_HOME%\platform-tools` to `PATH`.

---

## 4. Install Dependencies & Typecheck

```powershell
npm install
npm run typecheck
```

---

## 5. Configure Firebase (Spark Free Plan — ₹0)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project on the **Spark Free Plan**.
2. Enable **Authentication → Sign-in method → Email/Password**.
   - *(Optional)* Under **Authentication → Templates**, you can customize the wording of the free **Email address verification** and **Password reset** emails to say "Crocodile Pay".
3. Create a **Cloud Firestore** database (Production mode).
4. Open `firestore.rules`, replace `'payer@example.com'` on line 13 with your **exact** designated Crocodile email (lowercase), paste the entire file into **Firestore → Rules**, and click **Publish**.
5. *(Recommended for scale)* Create the two composite indexes listed in `firestore.indexes.json` under **Firestore → Indexes** (the app also includes an automatic fallback so it works immediately even before indexes finish building).
6. In Firebase Project Settings, add an **Android App** with package name `com.devansh.crocodilepay`, download `google-services.json`, and place it in the **project root** (next to `package.json`).

---

## 6. Configure OneSignal (Free Plan — ₹0) & `.env`

1. Create a free account at [OneSignal](https://onesignal.com/) and create a **Google Android (FCM)** app.
2. In Firebase Project Settings → **Service Accounts**, generate a private key JSON and upload it to OneSignal.
3. Copy `.env.example` to `.env`:
   ```powershell
   copy .env.example .env
   ```
4. Fill in `EXPO_PUBLIC_CROCODILE_EMAIL` (must match `firestore.rules` line 13), `EXPO_PUBLIC_ONESIGNAL_APP_ID`, and `EXPO_PUBLIC_ONESIGNAL_REST_API_KEY`.

---

## 7. Generate Native Android Project & Compile Release `.apk` on Windows

```powershell
npx expo prebuild --platform android --clean
```

Generate a one-time release keystore:
```powershell
cd android\app
keytool -genkeypair -v -storetype PKCS12 -keystore crocodile-pay-release.keystore -alias crocodile-key -keyalg RSA -keysize 2048 -validity 10000
```

Add signing credentials to `android/gradle.properties`:
```properties
MYAPP_UPLOAD_STORE_FILE=crocodile-pay-release.keystore
MYAPP_UPLOAD_KEY_ALIAS=crocodile-key
MYAPP_UPLOAD_STORE_PASSWORD=your_keystore_password
MYAPP_UPLOAD_KEY_PASSWORD=your_keystore_password
```

Compile the standalone `.apk`:
```powershell
cd android
.\gradlew.bat assembleRelease
```

Your installable `.apk` will be output at:
```text
android\app\build\outputs\apk\release\app-release.apk
```

Share that single `.apk` over WhatsApp to all 4 phones—your designated Crocodile signs up and verifies their email first, then the other 3 sign up, verify their emails, auto-pair, and get their personalized Glassmorphic Dagger Edition Card automatically! 🐊🚙🗡️


---

## 7. Zero-Storage APK Builds via GitHub Actions (Recommended for Low C: Drive Space & Kiro)

If your Windows PC has limited disk space (you don't need Android Studio, JDK, or Android SDK installed locally), this repo includes `.github/workflows/build-android-apk.yml` to compile the release `.apk` on GitHub's free Ubuntu runners:

1. **Create a Private GitHub Repository** and push this project folder (`.gitignore` already excludes `.env`, `google-services.json`, `node_modules/`, and `android/`).
2. **Convert `google-services.json` to Base64** (run in PowerShell in the folder containing your downloaded `google-services.json`):
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("google-services.json")) | Set-Clipboard
   ```
3. **Add GitHub Repository Secrets** (`Settings → Secrets and variables → Actions → New repository secret`):
   - `EXPO_PUBLIC_CROCODILE_EMAIL` — Your single Original Crocodile (Payer) email (must match line 13 of `firestore.rules`).
   - `EXPO_PUBLIC_SUPER_ADMIN_EMAIL` — `admin@crocodilepay.in`
   - `EXPO_PUBLIC_ONESIGNAL_APP_ID` — Your OneSignal App ID.
   - `EXPO_PUBLIC_ONESIGNAL_REST_API_KEY` — Your OneSignal REST API Key.
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID` — Your Firebase Project ID.
   - `EXPO_PUBLIC_FIREBASE_API_KEY` — Your Firebase Web API Key.
   - `GOOGLE_SERVICES_JSON_BASE64` — Paste the Base64 string copied in Step 2.
4. **Build & Download the `.apk`**:
   - Push any change to `main` (e.g., from **Kiro**) OR go to **GitHub → Actions → Build Crocodile Pay Android APK → Run workflow**.
   - Once green (~8–12 minutes), scroll to **Artifacts** at the bottom of the workflow run and download **`crocodile-pay-release-apk`** (`app-release.apk`) straight to your Android phone.

---

## 8. Super-Admin Sandbox Account ("Toyota Randhani" / `admin@crocodilepay.in`)

To test both **Crocodile (Payer)** and **Croc Holder (Requester)** flows on a single phone without touching or polluting the Original Crocodile's account:

1. **Create the Account in Firebase Console** (never hardcode passwords in source code):
   - Open **Firebase Console → Authentication → Users → Add user**.
   - Enter Email: `admin@crocodilepay.in` and your chosen password.
2. **Sign In Directly on Your Phone**:
   - Sign in with `admin@crocodilepay.in` — email verification is bypassed automatically for this sandbox account, and your profile auto-initializes as **Toyota Randhani**.
3. **1-Tap Mode Switching & 100% Ledger Isolation**:
   - Tap the **`⚡ CROC ⇄` / `⚡ HOLDER ⇄`** pill in the top-right header (or open **Profile & Swamp**) to flip instantly between Requester Mode and Payer Mode.
   - **Strict Sandbox Isolation**: Enforced in both app code and `firestore.rules`:
     - Toyota Randhani never overwrites `swamp_config/primary_crocodile`, so real Croc Holders never accidentally pair to the sandbox.
     - Requests sent by Toyota Randhani route strictly to Toyota Randhani's own Payer Dashboard (`crocodileUid == adminUid`), keeping the Original Crocodile's totals and ledger 100% separate.
