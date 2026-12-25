# AzubiWay Android App — Build, Signing & Release Guide

- **App Name**: AzubiWay
- **Package ID**: `ai.azubiway.app`
- **Version**: `1.0.0` (`versionCode: 1`)
- **Min Android**: API 24 (Android 7.0) · **Target SDK**: API 36
- **Founder**: Hamzah Suliman

> **Why no pre-compiled `.apk` / `.aab` binary was produced inside the cloud builder:**  
> The AI Studio cloud web container runs Node.js without Java JDK or the Android SDK. This complete native Capacitor 8 Android project (`android/`), icons, splash screens, Google Play assets, and automated GitHub Actions build workflow (`.github/workflows/android-release.yml`) are ready to compile the real signed APK & AAB in one step.

---

## Option A — Easiest (No coding: GitHub Actions cloud build)
1. Push this repository to GitHub.
2. Create your private Android upload keystore once on your computer (Java installed or inside Android Studio):
   ```bash
   keytool -genkey -v -keystore azubiway-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias azubiway
   ```
   *(Store this file and its passwords safely — Google Play requires the same upload key for future updates!)*
3. In your GitHub repo go to **Settings → Secrets and variables → Actions** and add:
   - `KEYSTORE_BASE64`: Base64 contents of `azubiway-release.jks` (`base64 -w 0 azubiway-release.jks`)
   - `KEYSTORE_PASSWORD`: your keystore password
   - `KEY_ALIAS`: `azubiway`
   - `KEY_PASSWORD`: your key password
4. Go to **Actions → Build AzubiWay Android Release (APK & AAB) → Run workflow**.
5. Download the finished signed **APK** and **AAB** directly from the workflow Artifacts.

## Option B — Local Android Studio build
1. Open the `android/` folder in **Android Studio** (JDK 21 + Android SDK 36).
2. Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in your keystore path & passwords.
3. Run **Build → Generate Signed Bundle / APK...** (choose **Android App Bundle (.aab)** for Google Play or **APK** for direct phone installation).

## Firebase Setup for Google Sign-In on Android
1. In **Firebase Console → Project Settings → Your apps → Add Android app**, register package name `ai.azubiway.app`.
2. Add your keystore's **SHA-1** and **SHA-256** fingerprints (and later Google Play's App Signing SHA-1/SHA-256 from Play Console → *App integrity*).
3. Download `google-services.json` and place it at `android/app/google-services.json`.

## Backend URL Configuration
By default, native Android `/api/*` calls connect over HTTPS to `https://azubiway.ai.studio` (configurable via `VITE_API_BASE_URL` before running `npm run build && npx cap sync android`). Keep `GEMINI_API_KEY` **only** on the backend server — never inside the Android app.
