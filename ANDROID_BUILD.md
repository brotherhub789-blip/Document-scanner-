# Doc Scanner — Android App (APK) Build Guide

This project now includes a complete **Capacitor Android Studio project** in the `android/` folder with:
- Pure black (`#000000`) & amber (`#FFB300`) dark theme + status/navigation bars
- Camera, Gallery, and storage permissions configured in `AndroidManifest.xml`
- Custom Doc Scanner launcher icons at all Android densities (`mdpi` – `xxxhdpi`)
- Pre-synced web build assets inside `android/app/src/main/assets/public`

---

## Option 1: Free Cloud `.APK` via GitHub Actions (No Android Studio needed)
1. Push/sync this project to GitHub.
2. Open the **Actions** tab in your GitHub repository.
3. Click **Build Android APK** → **Run workflow** (it also runs automatically on push to `main`).
4. Once finished (~3 minutes), download **`DocScanner-debug-apk`** and install `app-debug.apk` on your Android phone.

## Option 2: Build Locally in Android Studio
```bash
npm install
npm run android:sync
npm run android:open
```
Then in Android Studio:
- **Build → Build Bundle(s) / APK(s) → Build APK(s)** to create an installable `.apk`.
- **Build → Generate Signed Bundle / APK** for Google Play Store upload.

## Option 3: Instant Install without APK (PWA)
Open the published HTTPS link in **Google Chrome** on Android → tap **⋮** → **Install app** (or **Side Drawer → More → Install App**).
