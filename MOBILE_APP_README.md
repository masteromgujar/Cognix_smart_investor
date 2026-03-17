# Cognix - Android Mobile App

Your Cognix stock portfolio dashboard is now ready to be built as an Android mobile app!

## 🚀 Quick Start

### Option 1: Build APK Directly (Recommended for Testing)

1. **Build the web app:**
   ```bash
   npm run build
   ```

2. **Sync with Capacitor:**
   ```bash
   npx cap sync
   ```

3. **Open in Android Studio:**
   ```bash
   npx cap open android
   ```

4. **Build APK in Android Studio:**
   - Click **Build > Build Bundle(s) / APK(s) > Build APK(s)**
   - Wait for build to complete
   - Click **locate** to find the APK
   - Install on your Android device!

### Option 2: Use Command Line

```bash
# One command to build and open
npm run cap:android
```

## 📱 What You Get

- ✅ Full-featured stock portfolio dashboard
- ✅ All 30+ features working on mobile
- ✅ Native Android app experience
- ✅ Offline-capable (with service worker)
- ✅ Smooth animations and transitions
- ✅ Responsive design optimized for mobile

## 📋 Requirements

Before building, make sure you have:

1. **Android Studio** installed
   - Download: https://developer.android.com/studio
   - Includes Android SDK automatically

2. **Java JDK 11+**
   - Usually included with Android Studio
   - Or download separately if needed

3. **Android Device or Emulator**
   - Physical device (recommended for testing)
   - Or Android Emulator in Android Studio

## 🔧 Project Structure

```
cognix/
├── android/              # Android native project
│   └── app/
│       └── src/main/
│           └── assets/   # Your built web app
├── src/                  # React source code
├── dist/                 # Built web app (synced to Android)
├── capacitor.config.ts   # Capacitor configuration
└── package.json          # Dependencies
```

## 📦 Building the App

### Development Build (Debug APK)

1. Open Android Studio
2. Open the `android/` folder
3. Wait for Gradle sync to complete
4. Click **Run** (green play button) or press `Shift+F10`
5. Select your device/emulator
6. App will install and launch automatically

### Production Build (Release APK)

See `ANDROID_SETUP.md` for detailed instructions on:
- Creating a keystore
- Signing the APK
- Building release version
- Publishing to Google Play Store

## 🔄 Updating the App

After making changes to your React code:

```bash
# 1. Build the web app
npm run build

# 2. Sync changes to Android
npx cap sync

# 3. Rebuild in Android Studio
# (Or just run again if already open)
```

## 🎨 App Configuration

### Change App Name
Edit `capacitor.config.ts`:
```typescript
appName: 'Cognix'  // Change to your preferred name
```

### Change App ID
Edit `capacitor.config.ts`:
```typescript
appId: 'com.cognix.portfolio'  // Change to your package name
```

### App Icon
Replace icon files in:
- `android/app/src/main/res/mipmap-*/ic_launcher.png`
- Use Android Asset Studio: https://romannurik.github.io/AndroidAssetStudio/

### Splash Screen
Configured in `capacitor.config.ts` under `plugins.SplashScreen`

## 📲 Installing on Device

### Method 1: USB Debugging
1. Enable Developer Options on your Android device
2. Enable USB Debugging
3. Connect via USB
4. Run from Android Studio

### Method 2: Direct APK Install
1. Build APK in Android Studio
2. Transfer APK to device
3. Open APK file on device
4. Allow installation from unknown sources
5. Install

### Method 3: ADB Command
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

## 🐛 Troubleshooting

### "SDK not found"
- Open Android Studio
- Go to **Tools > SDK Manager**
- Install Android SDK Platform-Tools

### "Gradle sync failed"
- Check internet connection
- File > Invalidate Caches / Restart
- Try again

### "App crashes on launch"
- Check Logcat in Android Studio for errors
- Ensure API keys are set in environment variables
- Test with a simple build first

### "Build errors"
- Clean project: **Build > Clean Project**
- Rebuild: **Build > Rebuild Project**
- Check Java version (need JDK 11+)

## 📚 Additional Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Android Developer Guide](https://developer.android.com/guide)
- [Detailed Setup Guide](./ANDROID_SETUP.md)

## 🎯 Next Steps

1. ✅ Build and test on your device
2. ✅ Customize app icon and splash screen
3. ✅ Test all features on mobile
4. ✅ Build release APK for distribution
5. ✅ Publish to Google Play Store (optional)

## 💡 Tips

- Test on multiple Android versions if possible
- Use physical device for best performance testing
- Keep `npm run build && npx cap sync` workflow for updates
- Monitor app size (currently ~2-3MB base + assets)

---

**Ready to build?** Run `npm run cap:android` and start building! 🚀

