const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { execFile, spawn } = require("child_process");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;
const uploadFolder = path.join(__dirname, "uploads");
const publicFolder = path.join(__dirname, "public");
const publicBaseUrl = process.env.BACKEND_PUBLIC_URL || null;

if (!fs.existsSync(uploadFolder)) fs.mkdirSync(uploadFolder, { recursive: true });
if (!fs.existsSync(publicFolder)) fs.mkdirSync(publicFolder, { recursive: true });

const upload = multer({ dest: uploadFolder });

app.use(cors());
app.use(express.json());
app.use(
  express.static(publicFolder, {
    setHeaders: (res, filePath) => {
      res.set("Access-Control-Allow-Origin", "*");
      res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
      res.set("Cache-Control", "no-store");
      res.set("Accept-Ranges", "bytes");
      if (filePath.endsWith(".wav")) res.set("Content-Type", "audio/wav");
      if (filePath.endsWith(".mp3")) res.set("Content-Type", "audio/mpeg");
    },
  })
);

const languageNameToCode = {
  English: "en",
  Telugu: "te",
  Hindi: "hi",
  Tamil: "ta",
  Kannada: "kn",
  Malayalam: "ml",
  Marathi: "mr",
  Bengali: "bn",
  Gujarati: "gu",
  Punjabi: "pa",
  Urdu: "ur",
  Spanish: "es",
  French: "fr",
  German: "de",
  Japanese: "ja",
};

const languageCodeToName = Object.fromEntries(
  Object.entries(languageNameToCode).map(([name, code]) => [code, name])
);

const localToolsRoot = path.join(__dirname, "local-tools");
const defaultWhisperExe = path.join(localToolsRoot, "whisper", "whisper-cli.exe");
const defaultWhisperModel = path.join(localToolsRoot, "whisper", "ggml-base.bin");
const defaultFfmpegExe = path.join(localToolsRoot, "ffmpeg", "ffmpeg.exe");
const defaultPiperExe = path.join(localToolsRoot, "piper", "piper.exe");
const defaultPiperModel = path.join(localToolsRoot, "piper", "voices", "en_US-lessac-medium.onnx");

const LOCAL_STT_COMMAND = process.env.LOCAL_STT_COMMAND || defaultWhisperExe;
const LOCAL_STT_MODEL = process.env.LOCAL_STT_MODEL || defaultWhisperModel;
const LOCAL_FFMPEG_COMMAND = process.env.LOCAL_FFMPEG_COMMAND || defaultFfmpegExe;
const LOCAL_TRANSLATE_COMMAND = process.env.LOCAL_TRANSLATE_COMMAND || "argos-translate";
const LOCAL_PIPER_COMMAND = process.env.LOCAL_PIPER_COMMAND || defaultPiperExe;
const LOCAL_PIPER_MODEL = process.env.LOCAL_PIPER_MODEL || defaultPiperModel;
const LOCAL_COMMAND_TIMEOUT_MS = Number(process.env.LOCAL_COMMAND_TIMEOUT_MS || 20000);

const piperVoiceModelsByLanguage = {
  en: process.env.LOCAL_PIPER_MODEL_EN || process.env.LOCAL_PIPER_MODEL || defaultPiperModel,
  te: process.env.LOCAL_PIPER_MODEL_TE || path.join(localToolsRoot, "piper", "voices", "te.onnx"),
  hi: process.env.LOCAL_PIPER_MODEL_HI || path.join(localToolsRoot, "piper", "voices", "hi.onnx"),
  ta: process.env.LOCAL_PIPER_MODEL_TA || path.join(localToolsRoot, "piper", "voices", "ta.onnx"),
  kn: process.env.LOCAL_PIPER_MODEL_KN || path.join(localToolsRoot, "piper", "voices", "kn.onnx"),
  ml: process.env.LOCAL_PIPER_MODEL_ML || path.join(localToolsRoot, "piper", "voices", "ml.onnx"),
};

function normalizeLangCode(input, fallback = "en") {
  if (!input) return fallback;
  const s = String(input).trim();
  if (!s) return fallback;
  if (/^[a-z]{2}$/i.test(s)) return s.toLowerCase();
  return languageNameToCode[s] || fallback;
}

function extensionFromMime(mimeType) {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.includes("webm")) return ".webm";
  if (mime.includes("mpeg") || mime.includes("mp3")) return ".mp3";
  if (mime.includes("wav")) return ".wav";
  if (mime.includes("ogg")) return ".ogg";
  if (mime.includes("aac")) return ".aac";
  if (mime.includes("flac")) return ".flac";
  if (mime.includes("mp4") || mime.includes("m4a")) return ".m4a";
  return "";
}

function quoteToolPathForMessage(filePath) {
  const resolved = path.isAbsolute(filePath) ? filePath : path.join(__dirname, filePath);
  return path.relative(__dirname, resolved).replaceAll("\\", "/");
}

function ensureFileExists(filePath, label) {
  const resolved = path.isAbsolute(filePath) ? filePath : path.join(__dirname, filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`${label} not found at ${quoteToolPathForMessage(filePath)}. Put the uploaded file there or update .env.`);
  }
  return resolved;
}

function resolveCommand(command, label) {
  const hasPathSeparator = command.includes("/") || command.includes("\\");
  return hasPathSeparator ? ensureFileExists(command, label) : command;
}

function checkLocalSetup() {
  const checks = [
    ["Local STT executable", LOCAL_STT_COMMAND, true],
    ["Local STT model", LOCAL_STT_MODEL, false],
    ["FFmpeg executable", LOCAL_FFMPEG_COMMAND, true],
    ["Piper executable", LOCAL_PIPER_COMMAND, true],
    ["Piper English voice model", piperVoiceModelsByLanguage.en, false],
    ["Piper Telugu voice model", piperVoiceModelsByLanguage.te, false],
  ];

  return checks.map(([label, value, isCommand]) => {
    const hasPathSeparator = String(value).includes("/") || String(value).includes("\\");
    const needsFile = !isCommand || hasPathSeparator;
    const resolved = path.isAbsolute(value) ? value : path.join(__dirname, value);
    return {
      label,
      value,
      ok: needsFile ? fs.existsSync(resolved) : true,
    };
  });
}

function runExecFile(command, args, { timeoutMs = LOCAL_COMMAND_TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      args,
      { timeout: timeoutMs, windowsHide: true, maxBuffer: 10 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          const details = String(stderr || stdout || error.message || "").trim();
          reject(new Error(details || error.message));
          return;
        }
        resolve({ stdout: String(stdout || ""), stderr: String(stderr || "") });
      }
    );
  });
}

function runSpawnWithInput(command, args, input, { timeoutMs = LOCAL_COMMAND_TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`${path.basename(command)} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(stderr.trim() || stdout.trim() || `${path.basename(command)} exited with ${code}`));
    });

    child.stdin.write(input);
    child.stdin.end();
  });
}

async function transcribeAudioLocally(filePath, languageHintCode) {
  const sttCommand = resolveCommand(LOCAL_STT_COMMAND, "Local STT executable");
  const sttModel = ensureFileExists(LOCAL_STT_MODEL, "Local STT model");

  const startedAt = Date.now();
  const sttInputPath = await prepareAudioForLocalStt(filePath);
  const outputBase = path.join(uploadFolder, `stt-${Date.now()}`);
  const args = [
    "-m",
    sttModel,
    "-f",
    sttInputPath,
    "-otxt",
    "-of",
    outputBase,
    "-nt",
  ];

  if (languageHintCode) args.push("-l", languageHintCode);

  await runExecFile(sttCommand, args);
  const textPath = `${outputBase}.txt`;
  const text = fs.existsSync(textPath) ? (await fs.promises.readFile(textPath, "utf8")).trim() : "";
  fs.unlink(textPath, () => {});
  if (sttInputPath !== filePath) fs.unlink(sttInputPath, () => {});

  return {
    text,
    language: languageHintCode || "en",
    provider: "local-whisper",
    usedFallback: false,
    skipped: !text,
    latencyMs: Date.now() - startedAt,
  };
}

async function prepareAudioForLocalStt(filePath) {
  if (path.extname(filePath).toLowerCase() === ".wav") {
    return filePath;
  }

  const ffmpegCommand = resolveCommand(
    LOCAL_FFMPEG_COMMAND,
    "FFmpeg executable for converting phone audio to WAV"
  );
  const wavPath = path.join(uploadFolder, `stt-input-${Date.now()}.wav`);
  await runExecFile(ffmpegCommand, [
    "-y",
    "-i",
    filePath,
    "-ar",
    "16000",
    "-ac",
    "1",
    "-c:a",
    "pcm_s16le",
    wavPath,
  ]);
  return wavPath;
}

async function translateTextLocally({ text, sourceLang, targetLang }) {
  const clean = String(text || "").trim();
  if (!clean || sourceLang === targetLang) return clean;

  const startedAt = Date.now();
  const args = ["--from-lang", sourceLang, "--to-lang", targetLang, clean];
  const translateCommand = resolveCommand(LOCAL_TRANSLATE_COMMAND, "Argos Translate command");
  const { stdout } = await runExecFile(translateCommand, args);
  const translated = stdout.trim();

  return {
    text: translated || clean,
    provider: "argos-translate",
    latencyMs: Date.now() - startedAt,
  };
}

async function textToSpeechLocally({ text, targetLangCode }) {
  const piperCommand = resolveCommand(LOCAL_PIPER_COMMAND, "Piper executable");
  const configuredModel = piperVoiceModelsByLanguage[targetLangCode] || LOCAL_PIPER_MODEL;
  const piperModel = ensureFileExists(
    configuredModel,
    `Piper ${languageCodeToName[targetLangCode] || targetLangCode} voice model`
  );

  const startedAt = Date.now();
  const audioFilename = `translated-${Date.now()}.wav`;
  const audioFilePath = path.join(publicFolder, audioFilename);

  await runSpawnWithInput(
    piperCommand,
    ["--model", piperModel, "--output_file", audioFilePath],
    `${text}\n`
  );

  return {
    audioFilename,
    provider: `piper-${targetLangCode}`,
    usedFallback: false,
    latencyMs: Date.now() - startedAt,
  };
}

app.get("/health", (req, res) => {
  const setup = checkLocalSetup();
  res.json({
    ok: setup.every((item) => item.ok),
    mode: "local-no-api-key",
    tools: {
      stt: LOCAL_STT_COMMAND,
      translation: LOCAL_TRANSLATE_COMMAND,
      tts: LOCAL_PIPER_COMMAND,
    },
    setup,
  });
});

app.post("/api/translate-audio", upload.single("audio"), async (req, res) => {
  const requestStartedAt = Date.now();

  try {
    if (!req.file) {
      return res.status(400).json({ error: "Missing audio file" });
    }

    const ext = extensionFromMime(req.file.mimetype) || path.extname(req.file.originalname || "") || ".m4a";
    const filePathWithExt = `${req.file.path}${ext}`;
    await fs.promises.rename(req.file.path, filePathWithExt);
    req.file.path = filePathWithExt;

    const { detectedLanguageHint, targetLanguage, mode } = req.body;
    const targetLangCode = normalizeLangCode(targetLanguage, "te");
    const hintLangCode = normalizeLangCode(detectedLanguageHint, "en");
    const detectedLangName = languageCodeToName[hintLangCode] || hintLangCode;

    console.log("\nReceived audio file:", req.file.originalname, "->", path.basename(filePathWithExt));
    console.log("Local no-key pipeline: STT -> Argos Translate -> Piper TTS");
    console.log("Target Language:", languageCodeToName[targetLangCode] || targetLangCode, `(${targetLangCode})`);

    const stt = await transcribeAudioLocally(filePathWithExt, hintLangCode);

    if (stt.skipped || !stt.text) {
      return res.json({
        detectedText: "",
        detectedLanguage: hintLangCode,
        detectedLanguageName: detectedLangName,
        translatedText: "",
        audioUrl: null,
        meta: { skipped: true, provider: stt.provider, requestedMode: mode || "optionA" },
      });
    }

    const translation = await translateTextLocally({
      text: stt.text,
      sourceLang: hintLangCode,
      targetLang: targetLangCode,
    });

    const tts = await textToSpeechLocally({
      text: translation.text,
      targetLangCode,
    });

    const baseUrl = publicBaseUrl || `${req.protocol}://${req.get("host")}`;
    const audioUrl = `${baseUrl}/${tts.audioFilename}`;
    const totalLatencyMs = Date.now() - requestStartedAt;

    console.log("Detected Text:", stt.text);
    console.log("Translation:", translation.text);
    console.log("Audio URL:", audioUrl);
    console.log(`Done in ${totalLatencyMs}ms\n`);

    res.json({
      detectedText: stt.text,
      detectedLanguage: hintLangCode,
      detectedLanguageName: detectedLangName,
      translatedText: translation.text,
      audioUrl,
      meta: {
        provider: "local-option-a",
        sttProvider: stt.provider,
        translationProvider: translation.provider,
        ttsProvider: tts.provider,
        usedGemini: false,
        usedOpenAI: false,
        sttFallback: false,
        ttsFallback: false,
        speechLatencyMs: stt.latencyMs,
        translationLatencyMs: translation.latencyMs,
        ttsLatencyMs: tts.latencyMs,
        totalLatencyMs,
        targetLatencyMs: 2000,
        lowLatencyMode: true,
        requestedMode: mode || "optionA",
      },
    });
  } catch (error) {
    console.error("\nError:", error.message);
    res.status(500).json({
      error: error.message,
      code: "LOCAL_PIPELINE_ERROR",
    });
  } finally {
    if (req.file && req.file.path) fs.unlink(req.file.path, () => {});
  }
});

async function isBackendAlreadyRunning(portToCheck) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1000);

  try {
    const response = await fetch(`http://localhost:${portToCheck}/health`, { signal: controller.signal });
    if (!response.ok) return false;
    const body = await response.json().catch(() => null);
    return body?.ok === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

console.log("Translation Backend Ready!");
console.log("   Local STT: whisper.cpp compatible executable");
console.log("   Local Translation: Argos Translate CLI");
console.log("   Local TTS: Piper executable");
console.log("   API keys: not required");

const server = app.listen(port, () => {
  const os = require("os");
  const ipv4 =
    Object.values(os.networkInterfaces())
      .flat()
      .find((addr) => addr.family === "IPv4" && !addr.internal)?.address || "localhost";
  console.log("\nBackend API running!");
  console.log(`   Local:  http://localhost:${port}`);
  console.log(`   Network: http://${ipv4}:${port}\n`);
});

server.on("error", async (error) => {
  if (error.code === "EADDRINUSE") {
    if (await isBackendAlreadyRunning(port)) {
      console.log(`\nBackend is already running at http://localhost:${port}`);
      console.log("No new server was started.");
      process.exit(0);
    }

    console.error(`\nPort ${port} is already in use by another process.`);
    console.error("Stop that process, or start this backend with a different PORT value.");
    console.error("Example: $env:PORT=3001; npm run server");
    process.exit(1);
  }

  throw error;
});
