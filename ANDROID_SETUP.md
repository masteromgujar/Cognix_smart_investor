# Android App Setup Guide for Cognix

## Prerequisites

1. **Android Studio** - Download and install from [developer.android.com](https://developer.android.com/studio)
2. **Java Development Kit (JDK)** - Version 11 or higher
3. **Android SDK** - Installed via Android Studio

## Building the Android App

### Step 1: Build the Web App
```bash
npm run build
```

### Step 2: Sync with Capacitor
```bash
npx cap sync
```

### Step 3: Open in Android Studio
```bash
npx cap open android
```

Or manually:
```bash
# Open Android Studio
# File > Open > Navigate to android/ folder
```

## Building APK

### Debug APK (for testing)
1. Open the project in Android Studio
2. Go to **Build > Build Bundle(s) / APK(s) > Build APK(s)**
3. Wait for the build to complete
4. Click **locate** to find the APK file
5. The APK will be in: `android/app/build/outputs/apk/debug/app-debug.apk`

### Release APK (for distribution)

#### Step 1: Generate a Keystore
```bash
keytool -genkey -v -keystore cognix-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias cognix
```

#### Step 2: Configure Signing
1. Create `android/key.properties`:
```properties
storePassword=YOUR_STORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=cognix
storeFile=../cognix-release-key.jks
```

#### Step 3: Update build.gradle
The `android/app/build.gradle` file should already be configured for signing.

#### Step 4: Build Release APK
1. In Android Studio: **Build > Generate Signed Bundle / APK**
2. Select **APK**
3. Choose your keystore file
4. Enter passwords
5. Select **release** build variant
6. Click **Finish**

The signed APK will be in: `android/app/build/outputs/apk/release/app-release.apk`

## Installing on Device

### Via USB Debugging
1. Enable **Developer Options** on your Android device:
   - Go to Settings > About Phone
   - Tap **Build Number** 7 times
2. Enable **USB Debugging** in Developer Options
3. Connect device via USB
4. In Android Studio, click **Run** button or press `Shift+F10`
5. Select your device from the list

### Via ADB
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Via File Transfer
1. Transfer the APK file to your device
2. Open the APK file on your device
3. Allow installation from unknown sources if prompted
4. Install the app

## App Configuration

### App ID
The app ID is set in `capacitor.config.ts`:
- Current: `com.cognix.portfolio`
- Change if needed for your organization

### App Name
- Current: `Cognix`
- Can be changed in `capacitor.config.ts` and `android/app/src/main/res/values/strings.xml`

### Permissions
The app may need internet permission (already included):
- `android.permission.INTERNET`
- `android.permission.ACCESS_NETWORK_STATE`

## Updating the App

After making changes to your React app:

1. **Build the web app:**
   ```bash
   npm run build
   ```

2. **Sync with Capacitor:**
   ```bash
   npx cap sync
   ```

3. **Rebuild in Android Studio:**
   - Open Android Studio
   - Build > Rebuild Project
   - Run on device or build APK

## Troubleshooting

### Build Errors
- Make sure Android SDK is properly installed
- Check that Java JDK 11+ is installed
- Clean and rebuild: **Build > Clean Project** then **Build > Rebuild Project**

### App Crashes
- Check Android Studio Logcat for error messages
- Ensure all API keys are properly configured
- Test on different Android versions

### Network Issues
- The app uses HTTPS by default
- If you need HTTP, ensure `cleartext: true` is set in `capacitor.config.ts`

## Publishing to Google Play Store

1. **Create a Google Play Developer Account** ($25 one-time fee)
2. **Prepare Store Listing:**
   - App icon (512x512)
   - Screenshots
   - Description
   - Privacy policy
3. **Build App Bundle (AAB):**
   - In Android Studio: **Build > Generate Signed Bundle / APK**
   - Select **Android App Bundle**
   - Use your release keystore
4. **Upload to Play Console:**
   - Go to [play.google.com/console](https://play.google.com/console)
   - Create new app
   - Upload AAB file
   - Complete store listing
   - Submit for review

## Quick Commands

```bash
# Build and sync
npm run build && npx cap sync

# Open Android Studio
npx cap open android

# Full workflow
npm run cap:android
```

## Notes

- The app is a hybrid web app (React wrapped in native container)
- All features work the same as the web version
- Performance is optimized for mobile devices
- Offline functionality depends on service worker implementation

