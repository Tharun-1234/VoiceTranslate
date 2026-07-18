export type SupportedLanguageCode =
  | "en"
  | "te"
  | "hi"
  | "ta"
  | "kn"
  | "ml"
  | "mr"
  | "bn";

export const SUPPORTED_LANGUAGE_LABELS = [
  "English",
  "Telugu",
  "Hindi",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Bengali",
] as const;

export const LANGUAGE_CODE_BY_LABEL: Record<string, SupportedLanguageCode> = {
  English: "en",
  Telugu: "te",
  Hindi: "hi",
  Tamil: "ta",
  Kannada: "kn",
  Malayalam: "ml",
  Marathi: "mr",
  Bengali: "bn",
};

export const VOSK_MODEL_BY_CODE: Record<SupportedLanguageCode | "auto", string> = {
  en: "model-en-us",
  te: "model-te",
  hi: "model-hi",
  ta: "model-ta",
  kn: "model-kn",
  ml: "model-ml",
  mr: "model-mr",
  bn: "model-bn",
  auto: "model-multilingual",
};

export const TTS_LANGUAGE_BY_CODE: Record<SupportedLanguageCode, string> = {
  en: "en-US",
  te: "te-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  mr: "mr-IN",
  bn: "bn-IN",
};

export const MLKIT_LANGUAGE_BY_CODE: Record<SupportedLanguageCode, string> = {
  en: "en",
  te: "te",
  hi: "hi",
  ta: "ta",
  kn: "kn",
  ml: "ml",
  mr: "mr",
  bn: "bn",
};

export const DEFAULT_SOURCE_LANGUAGE: SupportedLanguageCode = "en";
export const DEFAULT_TARGET_LANGUAGE: SupportedLanguageCode = "te";

export function getLanguageCodeFromLabel(label?: string): SupportedLanguageCode | undefined {
  if (!label) return undefined;
  return LANGUAGE_CODE_BY_LABEL[label];
}

export function getTtsLanguageTag(languageCode: SupportedLanguageCode): string {
  return TTS_LANGUAGE_BY_CODE[languageCode] || "en-US";
}

export function getMlkitLanguageTag(languageCode: SupportedLanguageCode): string {
  return MLKIT_LANGUAGE_BY_CODE[languageCode] || "en";
}

export function getVoskModelForLanguage(
  languageCode?: SupportedLanguageCode | "auto"
): string {
  if (!languageCode) return VOSK_MODEL_BY_CODE.auto;
  return VOSK_MODEL_BY_CODE[languageCode] ?? VOSK_MODEL_BY_CODE.auto;
}
