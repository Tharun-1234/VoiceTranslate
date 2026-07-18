import Tts from "react-native-tts";
import { getTtsLanguageTag, SupportedLanguageCode } from "../utils/languageConfig";

export async function initializeTextToSpeech(
  languageCode: SupportedLanguageCode
): Promise<void> {
  try {
    const languageTag = getTtsLanguageTag(languageCode);
    await Tts.getInitStatus();
    await Tts.setDefaultLanguage(languageTag);
    await Tts.setDefaultRate(0.55, false);
  } catch (error) {
    throw new Error(
      `Text-to-speech initialization failed for ${languageCode}: ${error?.message || String(error)}`
    );
  }
}

export async function speakText(
  text: string,
  languageCode: SupportedLanguageCode
): Promise<void> {
  if (!text || text.trim().length === 0) {
    return;
  }

  const languageTag = getTtsLanguageTag(languageCode);
  await initializeTextToSpeech(languageCode);

  return new Promise((resolve, reject) => {
    const onFinish = () => {
      cleanup();
      resolve();
    };

    const onError = (event: any) => {
      cleanup();
      reject(new Error(event?.message || String(event || "TTS error")));
    };

    const cleanup = () => {
      Tts.removeEventListener("tts-finish", onFinish);
      Tts.removeEventListener("tts-error", onError);
    };

    Tts.addEventListener("tts-finish", onFinish);
    Tts.addEventListener("tts-error", onError);
    Tts.speak(text, { language: languageTag });
  });
}

export async function stopTextToSpeech(): Promise<void> {
  try {
    Tts.stop();
  } catch {
    // ignore
  }
}
