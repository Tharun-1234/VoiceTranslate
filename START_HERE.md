# VoiceConvert - Quick Start Guide

## Your IP Address: `10.223.64.41`

## 🚀 Quick Setup (2 minutes)

### Terminal 1 - Backend
```bash
npm run server
```
✅ Should show: `Network: http://10.223.64.41:3000`

### Terminal 2 - Expo  
```bash
npm start
```
Scan QR code with **Expo Go** app

## ✅ What Was Fixed

| Issue | Fix |
|-------|-----|
| Audio not playing | Proper speaker config, volume control |
| Network connection failed | Use IP instead of localhost |
| Backend API errors | Fixed OpenAI API calls (Whisper, GPT, TTS) |
| Missing permissions | Added audio permissions in app.json |
| No environment config | Added EXPO_PUBLIC_API_BASE_URL |

## 🎤 Test It
1. Tap mic button
2. Speak in English (2-3 seconds)
3. See detected text
4. Hear translated audio automatically

## ⚙️ If Network Still Fails

1. **Check backend is running** - Terminal 1 should show `✅ Backend API running!`
2. **Reload app** - Close Expo Go, scan QR again
3. **Check firewall** - Windows Firewall may block port 3000
4. **Same WiFi?** - Phone & computer must be on same network
5. **Test manually** - Open `http://10.223.64.41:3000` in browser (should show 404)

## 🔐 Security
Your OpenAI API key is in `.env` - regenerate it after testing:
https://platform.openai.com/api-keys

---

**Files Changed:**
- `.env` - IP configured
- `app.json` - Permissions added  
- `src/hooks/useSpeechTranslator.js` - Audio playback fixed
- `server.js` - OpenAI API calls corrected
- `src/services/api.js` - Network config improved
