declare module "react-native-vosk" {
  type VoskOptions = {
    grammar?: string[];
    sampleRate?: number;
  };

  class Vosk {
    loadModel(path: string): Promise<void>;
    start(options?: VoskOptions): Promise<void>;
    stop(): void;
    unload(): void;
    onResult(listener: (result: string) => void): { remove: () => void };
    onPartialResult(listener: (result: string) => void): { remove: () => void };
    onError(listener: (error: any) => void): { remove: () => void };
  }

  export default Vosk;
}

declare module "react-native-mlkit-translate" {
  export function translate(
    text: string,
    sourceLanguage: string,
    targetLanguage: string,
    requireWifiToDownloadModel?: boolean
  ): Promise<string>;
  export function getDownloadedModels(): Promise<string[]>;
  export function downloadModel(languageCode: string, requireWifi?: boolean): Promise<void>;
  export function deleteDownloadedModel(languageCode: string): Promise<void>;
}

declare module "react-native-tts" {
  const Tts: {
    getInitStatus(): Promise<string>;
    setDefaultLanguage(language: string): Promise<void>;
    setDefaultRate(rate: number, skipTransform?: boolean): Promise<void>;
    speak(text: string, options?: any): void;
    stop(): void;
    addEventListener(event: string, callback: (...args: any[]) => void): void;
    removeEventListener(event: string, callback: (...args: any[]) => void): void;
  };
  export default Tts;
}
