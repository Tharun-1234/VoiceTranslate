import AsyncStorage from "@react-native-async-storage/async-storage";

export type TranslationHistoryEntry = {
  id: string;
  timestamp: number;
  sourceText: string;
  sourceLanguage: string;
  translatedText: string;
  targetLanguage: string;
};

const STORAGE_KEY = "@Voiceconvert:translationHistory";
const MAX_HISTORY_RECORDS = 200;

export async function loadTranslationHistory(): Promise<TranslationHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as TranslationHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveTranslationHistoryEntry(
  entry: TranslationHistoryEntry
): Promise<void> {
  try {
    const history = await loadTranslationHistory();
    const next = [entry, ...history].slice(0, MAX_HISTORY_RECORDS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors for now
  }
}

export async function clearTranslationHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
