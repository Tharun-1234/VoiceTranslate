import Constants from "expo-constants";
import { Platform } from "react-native";

const getHostFromDebugger = () => {
  const hostPort = Constants.manifest?.debuggerHost || Constants.expoGo?.hostUri;
  if (!hostPort) return null;
  return hostPort.split(":")[0];
};

const configApiBaseUrl =
  Constants.expoConfig?.extra?.apiBaseUrl ||
  Constants.manifest?.extra?.apiBaseUrl ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  null;

const defaultWebBaseUrl = (() => {
  if (configApiBaseUrl) {
    return configApiBaseUrl;
  }
  if (process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  return "http://localhost:3000";
})();

const nativeHost = getHostFromDebugger();
const androidEmulatorBaseUrl = "http://10.0.2.2:3000";
const REQUEST_TIMEOUT_MS = 12000;

export const API_BASE_URL = (() => {
  if (configApiBaseUrl) {
    return configApiBaseUrl;
  }

  if (Platform.OS === "web") {
    return defaultWebBaseUrl;
  }

  if (Platform.OS === "android") {
    return nativeHost ? `http://${nativeHost}:3000` : androidEmulatorBaseUrl;
  }

  if (Platform.OS === "ios") {
    return nativeHost ? `http://${nativeHost}:3000` : "http://localhost:3000";
  }

  return "http://localhost:3000";
})();

const uniqueUrls = (urls) => [...new Set(urls.filter(Boolean))];

const getApiBaseUrlCandidates = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  const debuggerUrl = nativeHost ? `http://${nativeHost}:3000` : null;

  if (Platform.OS === "android") {
    return uniqueUrls([API_BASE_URL, envUrl, debuggerUrl, androidEmulatorBaseUrl]);
  }

  if (Platform.OS === "ios") {
    return uniqueUrls([API_BASE_URL, envUrl, debuggerUrl, "http://localhost:3000"]);
  }

  return uniqueUrls([API_BASE_URL, envUrl, "http://localhost:3000"]);
};

const fetchWithTimeout = async (url, options, timeoutMs = REQUEST_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
};

const createSpeechTranslateForm = ({ audioUri, detectedLanguageHint, targetLanguage, mode }) => {
  const form = new FormData();
  const fileName = `chunk-${Date.now()}.m4a`;

  let filePayload = null;
  if (audioUri instanceof Blob) {
    filePayload = new File([audioUri], fileName, { type: audioUri.type || "audio/webm" });
  } else if (typeof audioUri === "string" && audioUri.startsWith("data:")) {
    const [header, base64] = audioUri.split(",");
    const mime = header.match(/data:([^;]+);/)?.[1] || "audio/webm";
    const bytes = atob(base64);
    const buffer = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i += 1) {
      buffer[i] = bytes.charCodeAt(i);
    }
    const blob = new Blob([buffer], { type: mime });
    filePayload = new File([blob], fileName, { type: mime });
  } else if (typeof audioUri === "string") {
    filePayload = {
      uri: audioUri,
      type: "audio/m4a",
      name: fileName,
    };
  }

  if (!filePayload) {
    throw new Error("Unsupported audio payload format");
  }

  form.append("audio", filePayload);

  if (detectedLanguageHint) form.append("detectedLanguageHint", detectedLanguageHint);
  if (targetLanguage) form.append("targetLanguage", targetLanguage);
  if (mode) form.append("mode", mode);

  return form;
};

export async function postSpeechTranslateTts({
  audioUri,
  detectedLanguageHint,
  targetLanguage,
  mode,
}) {
  let candidates = [];

  try {
    candidates = getApiBaseUrlCandidates();
    console.log("API Configuration:");
    console.log("   URLs:", candidates.join(", "));
    console.log("   Platform:", Platform.OS);
    console.log("   Config API base URL:", configApiBaseUrl);
    console.log("   Env EXPO_PUBLIC_API_BASE_URL:", process.env.EXPO_PUBLIC_API_BASE_URL);

    let res = null;
    let usedBaseUrl = candidates[0];
    let lastNetworkError = null;

    for (const baseUrl of candidates) {
      try {
        res = await fetchWithTimeout(`${baseUrl}/api/translate-audio`, {
          method: "POST",
          headers: {
            Accept: "application/json",
          },
          body: createSpeechTranslateForm({ audioUri, detectedLanguageHint, targetLanguage, mode }),
        });
        usedBaseUrl = baseUrl;
        break;
      } catch (networkError) {
        lastNetworkError = networkError;
        console.warn(`Could not reach backend at ${baseUrl}:`, networkError?.message || String(networkError));
      }
    }

    if (!res && lastNetworkError) {
      throw lastNetworkError;
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      let body = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = null;
      }

      const error = new Error(body?.error || `Backend error ${res.status}: ${text || res.statusText}`);
      error.status = res.status;
      error.code = body?.code;
      error.retryAfterSec = body?.retryAfterSec;
      throw error;
    }

    const payload = await res.json();
    console.log("   Connected URL:", usedBaseUrl);
    console.log("Backend Response:", JSON.stringify(payload, null, 2));

    if (!payload) {
      throw new Error("Backend returned null or undefined response");
    }

    if (payload.audioUrl) {
      try {
        const audioPath = new URL(payload.audioUrl).pathname;
        payload.audioUrl = `${usedBaseUrl}${audioPath}`;
      } catch {
        payload.audioUrl = `${usedBaseUrl}/${String(payload.audioUrl).replace(/^\/+/, "")}`;
      }
    }

    return payload;
  } catch (e) {
    const message = e?.message || String(e);
    console.error("API Error:", message);
    if (message === "Network request failed") {
      const checkedUrls = candidates.length ? candidates.join(", ") : API_BASE_URL;
      throw new Error(
        `Network request failed. Start the backend, then check that your phone/emulator can reach one of these backend URLs: ${checkedUrls}. If using a real phone, keep it on the same Wi-Fi as this computer and allow Node.js through Windows Firewall.`
      );
    }
    throw e;
  }
}
