import { PermissionsAndroid, Platform } from "react-native";
import Vosk from "react-native-vosk";
import {
    SupportedLanguageCode,
    getVoskModelForLanguage,
} from "../utils/languageConfig";

export type SpeechRecognitionResult = {
  text: string;
  isFinal: boolean;
};

export type SpeechRecognitionListener = (
  result: SpeechRecognitionResult
) => void;

export type SpeechRecognitionErrorListener = (error: string) => void;

class SpeechRecognitionService {
  private vosk = new Vosk();
  private currentModelPath?: string;
  private resultListener?: { remove: () => void };
  private partialResultListener?: { remove: () => void };
  private errorListener?: { remove: () => void };
  private onResultCallback?: SpeechRecognitionListener;
  private onPartialResultCallback?: SpeechRecognitionListener;
  private onErrorCallback?: SpeechRecognitionErrorListener;

  async requestMicrophonePermission(): Promise<void> {
    if (Platform.OS !== "android") {
      return;
    }

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: "Microphone Permission",
        message:
          "Voiceconvert needs access to the microphone to recognize speech locally.",
        buttonPositive: "Allow",
      }
    );

    if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error("Microphone permission denied.");
    }
  }

  async loadModel(languageCode: SupportedLanguageCode | "auto" = "auto") {
    const modelPath = getVoskModelForLanguage(languageCode);
    if (this.currentModelPath === modelPath) {
      return;
    }

    await this.vosk.loadModel(modelPath);
    this.currentModelPath = modelPath;
  }

  startListeners() {
    this.stopListeners();

    this.resultListener = this.vosk.onResult((result) => {
      if (this.onResultCallback) {
        this.onResultCallback({ text: result, isFinal: true });
      }
    });

    this.partialResultListener = this.vosk.onPartialResult((result) => {
      if (this.onPartialResultCallback) {
        this.onPartialResultCallback({ text: result, isFinal: false });
      }
    });

    this.errorListener = this.vosk.onError((error) => {
      if (this.onErrorCallback) {
        const message = error?.message || String(error);
        this.onErrorCallback(message);
      }
    });
  }

  stopListeners() {
    this.resultListener?.remove();
    this.partialResultListener?.remove();
    this.errorListener?.remove();
    this.resultListener = undefined;
    this.partialResultListener = undefined;
    this.errorListener = undefined;
  }

  onResult(callback: SpeechRecognitionListener) {
    this.onResultCallback = callback;
  }

  onPartialResult(callback: SpeechRecognitionListener) {
    this.onPartialResultCallback = callback;
  }

  onError(callback: SpeechRecognitionErrorListener) {
    this.onErrorCallback = callback;
  }

  async start(options?: { grammar?: string[]; sampleRate?: number }) {
    await this.requestMicrophonePermission();
    this.startListeners();
    await this.vosk.start(options);
  }

  async stop() {
    try {
      this.vosk.stop();
    } catch {
      // ignore
    }
    this.stopListeners();
  }

  async unload() {
    try {
      await this.vosk.unload();
    } catch {
      // ignore
    }
    this.stopListeners();
    this.currentModelPath = undefined;
  }
}

export default new SpeechRecognitionService();
