# Build, Signing & Installation Guide

## App Metadata
- **App Name**: `MyAI`
- **Package Identifier**: `com.myai.companion`
- **Version**: `1.0.0` (`versionCode: 1`)
- **Primary Platform**: Android (Portrait)

## 1. Preparing Native Project
```bash
npm install
npx expo prebuild --platform android
```

Ensure `android/local.properties` points to your Android SDK:
```properties
sdk.dir=C\:\\Users\\<USER>\\AppData\\Local\\Android\\Sdk
```

## 2. Building Debug APK
```powershell
cd android
.\gradlew.bat assembleDebug --no-daemon
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

## 3. Generating a Release Signing Keystore
Never commit keystores or passwords to GitHub (`*.jks`, `*.keystore`, and `keystore/` are ignored in `.gitignore`).

```powershell
keytool -genkeypair -v -storetype PKCS12 `
  -keystore keystore/myai-release.jks `
  -alias myai-release-key `
  -keyalg RSA -keysize 2048 -validity 10000
```

## 4. Building Signed Release APK
Pass your signing credentials as Gradle properties (or set them in your local, untracked `android/gradle.properties`):
```powershell
cd android
.\gradlew.bat assembleRelease --no-daemon `
  -PMYAI_UPLOAD_STORE_FILE=../../keystore/myai-release.jks `
  -PMYAI_UPLOAD_STORE_PASSWORD="<store-password>" `
  -PMYAI_UPLOAD_KEY_ALIAS="myai-release-key" `
  -PMYAI_UPLOAD_KEY_PASSWORD="<key-password>"
```
Copy the signed APK to `dist/MyAI-release.apk`.

## 5. Installing on an Android Phone
### Via USB (`adb`)
```bash
adb install -r dist/MyAI-release.apk
```
### Direct APK Install
Transfer `dist/MyAI-release.apk` to your phone, tap it in Files, and allow "Install unknown apps" for your file manager if prompted.

## Known Limitations
- First-time notification delivery and exact-alarm timing depend on granting Android 13+ notification permission and exact-alarm/battery settings.
- Optional Google Drive backup requires configuring `EXPO_PUBLIC_GOOGLE_CLIENT_ID` in `.env`; without it, MyAI operates 100% offline with local JSON/CSV export and restore.
