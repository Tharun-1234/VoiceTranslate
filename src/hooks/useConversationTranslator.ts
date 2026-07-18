import { useCallback, useEffect, useRef, useState } from "react";
import {
    clearTranslationHistory,
    loadTranslationHistory,
    saveTranslationHistoryEntry,
    TranslationHistoryEntry,
} from "../services/historyService";
import speechRecognitionService, {
    SpeechRecognitionResult,
} from "../services/speechRecognitionService";
import {
    speakText,
    stopTextToSpeech,
} from "../services/textToSpeechService";
import {
    ensureTranslationModel,
    translateText,
} from "../services/translationService";
import {
    DEFAULT_SOURCE_LANGUAGE,
    DEFAULT_TARGET_LANGUAGE,
    getLanguageCodeFromLabel
} from "../utils/languageConfig";

export type UseConversationTranslatorParams = {
  sourceLanguageLabel?: string;
  targetLanguageLabel?: string;
};

export type ConversationTranslatorState = {
  listening: boolean;
  processing: boolean;
  speaking: boolean;
  detectedText: string;
  detectedLanguage: string;
  translatedText: string;
  error: string | null;
  history: TranslationHistoryEntry[];
  start: () => Promise<void>;
  stop: () => Promise<void>;
  replayTranslation: () => Promise<void>;
  clearHistory: () => Promise<void>;
};

export default function useConversationTranslator({
  sourceLanguageLabel,
  targetLanguageLabel,
}: UseConversationTranslatorParams): ConversationTranslatorState {
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [detectedText, setDetectedText] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<TranslationHistoryEntry[]>([]);

  const activeRef = useRef(false);
  const currentSourceTextRef = useRef<string>("");
  const lastSavedTextRef = useRef<string>("");

  const sourceLanguageCode =
    getLanguageCodeFromLabel(sourceLanguageLabel) || DEFAULT_SOURCE_LANGUAGE;
  const targetLanguageCode =
    getLanguageCodeFromLabel(targetLanguageLabel) || DEFAULT_TARGET_LANGUAGE;

  const updateHistoryState = useCallback(async () => {
    const stored = await loadTranslationHistory();
    setHistory(stored);
  }, []);

  const appendHistory = useCallback(
    async (payload: Omit<TranslationHistoryEntry, "id" | "timestamp">) => {
      const nextEntry: TranslationHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        ...payload,
      };

      await saveTranslationHistoryEntry(nextEntry);
      await updateHistoryState();
    },
    [updateHistoryState]
  );

  const stopRecognition = useCallback(async () => {
    try {
      await speechRecognitionService.stop();
    } catch {
      // ignore stop failure
    }
  }, []);

  const stopAllProcessing = useCallback(async () => {
    activeRef.current = false;
    await stopRecognition();
    await stopTextToSpeech();
    setListening(false);
    setSpeaking(false);
    setProcessing(false);
  }, [stopRecognition]);

  const handleRecognitionResult = useCallback(
    async (result: SpeechRecognitionResult) => {
      const text = result.text?.trim();
      if (!text) {
        return;
      }

      if (text === lastSavedTextRef.current) {
        return;
      }

      currentSourceTextRef.current = text;
      lastSavedTextRef.current = text;
      setDetectedText(text);
      setDetectedLanguage(sourceLanguageLabel || "Auto Detect");
      setProcessing(true);
      setError(null);

      try {
        await stopRecognition();
        const translated = await translateText(
          text,
          sourceLanguageCode,
          targetLanguageCode
        );

        setTranslatedText(translated);
        setSpeaking(true);
        await speakText(translated, targetLanguageCode);
        setSpeaking(false);

        await appendHistory({
          sourceText: text,
          sourceLanguage: sourceLanguageLabel || sourceLanguageCode,
          translatedText: translated,
          targetLanguage: targetLanguageLabel || targetLanguageCode,
        });
      } catch (err) {
        setError(err?.message || String(err));
      } finally {
        setProcessing(false);
        if (activeRef.current) {
          try {
            await speechRecognitionService.start();
          } catch (startError) {
            setError(
              startError?.message || String(startError || "Failed to restart listening")
            );
            setListening(false);
          }
        }
      }
    },
    [appendHistory, sourceLanguageCode, sourceLanguageLabel, targetLanguageCode, targetLanguageLabel, stopRecognition]
  );

  const setupListeners = useCallback(() => {
    speechRecognitionService.onPartialResult(({ text }) => {
      if (text && text.trim().length > 0) {
        setDetectedText(text.trim());
      }
    });

    speechRecognitionService.onResult(handleRecognitionResult);

    speechRecognitionService.onError((errorText) => {
      setError(errorText);
      setProcessing(false);
      setListening(false);
    });
  }, [handleRecognitionResult]);

  const start = useCallback(async () => {
    if (listening) return;
    setError(null);
    activeRef.current = true;
    setProcessing(true);

    try {
      await speechRecognitionService.loadModel(sourceLanguageCode);
      await ensureTranslationModel(targetLanguageCode);
      setupListeners();
      await speechRecognitionService.start();
      setListening(true);
    } catch (err) {
      setError(err?.message || String(err));
      activeRef.current = false;
      setListening(false);
    } finally {
      setProcessing(false);
    }
  }, [listening, setupListeners, sourceLanguageCode, targetLanguageCode]);

  const stop = useCallback(async () => {
    await stopAllProcessing();
  }, [stopAllProcessing]);

  const replayTranslation = useCallback(async () => {
    if (!translatedText) {
      return;
    }

    setSpeaking(true);
    setError(null);

    try {
      await speakText(translatedText, targetLanguageCode);
    } catch (err) {
      setError(err?.message || String(err));
    } finally {
      setSpeaking(false);
    }
  }, [targetLanguageCode, translatedText]);

  const clearHistoryAction = useCallback(async () => {
    await clearTranslationHistory();
    await updateHistoryState();
  }, [updateHistoryState]);

  useEffect(() => {
    updateHistoryState();
    return () => {
      activeRef.current = false;
      speechRecognitionService.stop();
      stopTextToSpeech();
    };
  }, [updateHistoryState]);

  return {
    listening,
    processing,
    speaking,
    detectedText,
    detectedLanguage,
    translatedText,
    error,
    history,
    start,
    stop,
    replayTranslation,
    clearHistory: clearHistoryAction,
  };
}
