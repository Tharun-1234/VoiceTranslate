# Debugging: Translated Voice Not Visible or Audible

## Quick Checklist

### 1. Backend Is Running
- [ ] Open terminal and run: `npm run server`
- [ ] You should see: `Backend API running!`
- [ ] Check URLs:
  - Local: `http://localhost:3000`
  - Network: `http://YOUR_IP:3000`
- [ ] Test health: Open browser and visit `http://10.223.64.41:3000/health`
  - You should see: `{"ok":true}`

### 2. Frontend Is Connected
- [ ] Open browser console (F12)
- [ ] Look for API Configuration logs:
  ```
  API Configuration:
     URLs: http://10.223.64.41:3000, http://localhost:3000
     Platform: web
  ```
- [ ] Should show "Connected URL: http://10.223.64.41:3000"

### 3. Audio Files Are Being Created
- [ ] Check `public/` folder while recording
- [ ] You should see files like: `translated-1234567890.wav` or `translated-1234567890.mp3`
- [ ] If folder is empty:
  - Backend might be failing
  - Check server console for errors

### 4. Check Server Logs
While translating, watch the server terminal for these logs:

**Success Case:**
```
Received audio file: chunk-XXXXX.m4a
Audio size: XX.X KB
Detected Text: [detected speech]
Detected Language: English (en)
Translation: [translated text]
Generating translated audio...
Audio URL: http://10.223.64.41:3000/translated-1234567890.wav
Done in XXXms
```

**Error Cases:**
- "No speech detected" - Speak louder/longer (3+ seconds)
- "Audio too small" - Same as above
- "Gemini free-tier limit reached" - Wait 30+ seconds
- "Network request failed" - Check Gemini API key validity

## Advanced Debugging

### Check Browser Console
1. Open DevTools (F12)
2. Click **Console** tab
3. Speak into mic and look for:

**Success logs:**
```
🎤 [WEB] Starting web recording...
✅ [WEB] Recording started
📝 [WEB] Recording blob ready
✅ Backend Response: {...}
🔊 Audio URL received, will play: http://10.223.64.41:3000/translated-1234567890.wav
▶️ Starting playback of: http://10.223.64.41:3000/translated-1234567890.wav
✅ [WEB] Audio ended
```

**Failure logs:**
- ⚠️ No audio URL in response
- ⚠️ No detectedText in response
- ❌ [WEB] Audio error
- ❌ [WEB] Playback promise error

### Check Network Requests
1. Open DevTools → **Network** tab
2. Click mic button
3. Look for `POST /api/translate-audio` request
4. Check **Response** tab:
   - Should contain `audioUrl`, `translatedText`, `detectedText`
   - `audioUrl` should be: `http://10.223.64.41:3000/translated-XXXXX.wav`

### Check API Key
1. Open .env file
2. Verify `GEMINI_API_KEY` is set and not empty
3. Test key validity at: https://aistudio.google.com/app/apikey
4. Key should look like: `AQ.Ab8RN6JrFXi07wmkH4cmWZ...`

### Test Audio URL Directly
1. Get a valid audio URL from the logs
2. Open it directly in browser: `http://10.223.64.41:3000/translated-XXXXX.wav`
3. Should start downloading or playing audio file

## Common Issues & Fixes

### Issue: "Network request failed"
**Cause:** Frontend can't reach backend at `http://10.223.64.41:3000`

**Fix:**
1. Verify backend is running: `npm run server`
2. Verify IP address: Check that `10.223.64.41` is your actual machine IP
   - Windows: Run `ipconfig` in terminal, look for IPv4
3. Update .env if IP changed:
   ```
   EXPO_PUBLIC_API_BASE_URL=http://YOUR_NEW_IP:3000
   ```
4. Restart frontend after changing .env

### Issue: "No speech detected"
**Cause:** Backend didn't receive clear audio

**Fix:**
1. Speak louder and longer (3+ seconds)
2. Check microphone works:
   - Try recording on your computer normally
   - Test on a different app
3. Reduce background noise

### Issue: Audio plays but text doesn't show
**Cause:** Translation failed

**Fix:**
1. Check browser console for error messages
2. Check server logs for warnings
3. Verify Gemini API key (see above)

### Issue: Text shows but audio doesn't play
**Cause:** Audio file issues

**Fix:**
1. Check if audio file was created in `public/` folder
2. Try audio URL directly in browser (see above)
3. Check browser console for playback errors
4. Try with OpenAI fallback:
   - Add `OPENAI_API_KEY` to .env
   - Delete TTS files from `public/` folder
   - Try again

### Issue: "Gemini free-tier limit reached"
**Cause:** Rate limited by Google

**Fix:**
1. Wait 30+ seconds
2. Try again
3. Consider adding OpenAI API key as fallback

## Testing Flow

1. **Start Backend**
   ```bash
   npm run server
   ```
   Look for: `Backend API running!`

2. **Test Health**
   ```bash
   curl http://10.223.64.41:3000/health
   ```
   Should return: `{"ok":true}`

3. **Open Frontend**
   - Web: `npm run web` (then open `http://localhost:3000`)
   - Or open deployed URL

4. **Check Logs**
   - Server terminal: Watch for translation progress
   - Browser console (F12): Look for playback logs

5. **Click Mic & Speak**
   - Speak clearly for 3+ seconds
   - Wait for 3 seconds of silence to auto-stop
   - Check both server logs and browser console

## File Structure
```
public/           ← Audio files should appear here
  translated-1234567890.wav
  translated-1234567890.mp3
  
uploads/          ← Temp upload files (auto-cleaned)
```

## Environment Variables Reference
```env
# Backend listening port (default 3000)
PORT=3000

# API URL for frontend
EXPO_PUBLIC_API_BASE_URL=http://10.223.64.41:3000

# Public URL for serving audio files (optional)
BACKEND_PUBLIC_URL=http://10.223.64.41:3000

# Required: Gemini API key
GEMINI_API_KEY=AQ.Ab8RN6JrFXi07wmkH4cmWZ...

# Optional fallback (if Gemini fails)
OPENAI_API_KEY=sk-...
```

## Need More Help?

1. Check **Browser Console** (F12) for detailed error messages
2. Check **Server Terminal** for backend errors
3. Try the network troubleshooting steps above
4. Ensure `.env` file has valid API keys
