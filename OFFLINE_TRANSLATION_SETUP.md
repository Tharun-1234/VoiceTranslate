# Offline Voice Translator Setup

This project is now configured for a fully offline two-way speech translation flow on Android.

## What was completed

- Installed native libraries:
  - `react-native-vosk`
  - `react-native-mlkit-translate`
  - `react-native-tts`
  - `@react-native-async-storage/async-storage`
- Added offline translator services and hook integration.
- Updated `app.json` with `react-native-vosk` Expo config plugin.
- Generated Android native project files via `expo prebuild`.

## Required assets

1. Download one or more Vosk speech models for the supported languages.
2. Place the extracted model directory under `assets/model-multilingual`.
   - Example: `assets/model-multilingual/` must contain the Vosk model files.
   - The plugin expects the model directory to be a valid Vosk model.

## Recommended Android build flow

1. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```

2. Generate native Android config (already done):
   ```bash
   npx expo prebuild --platform android --no-install
   ```

3. Run the app on an Android device/emulator:
   ```bash
   npx expo run:android
   ```

## Notes

- `react-native-mlkit-translate` currently supports Android only. Offline translation models must be downloaded to the device at runtime or via app installation.
- `react-native-vosk` requires offline speech models to be bundled in `assets/model-multilingual`.
- This setup is for a custom development build / prebuilt native workflow, not plain Expo Go.

## Troubleshooting

- If app fails to start, verify that `assets/model-multilingual` contains a valid Vosk model.
- If translation fails, check that ML Kit translation models are downloaded on the Android device.
- If you see `Plugin not found: react-native-vosk` in editor diagnostics, the package is installed and the project has been prebuilt; restart the editor or reload the workspace.
