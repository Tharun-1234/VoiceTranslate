import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { CODE_TO_LANG, DEFAULT_TTS_LANGUAGE_CODE } from "../constants/languageCodes";
import { postSpeechTranslateTts } from "../services/api";

const isWeb = Platform.OS === "web";
const hasWebAudioRecordingSupport =
  typeof navigator !== "undefined" &&
  navigator.mediaDevices &&
  typeof navigator.mediaDevices.getUserMedia === "function" &&
  typeof MediaRecorder !== "undefined";

const DEFAULT_MAX_RECORDING_MS = 30000;
const AUTO_STOP_AFTER_SILENCE_MS = 3000;
const MIN_RECORDING_BEFORE_SILENCE_MS = 450;
const WEB_SPEECH_RMS_THRESHOLD = 0.025;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function toSafeTargetLanguageCode(targetLabel) {
  const code = CODE_TO_LANG[targetLabel];
  return code || DEFAULT_TTS_LANGUAGE_CODE;
}

export default function useSpeechTranslator({ sourceLanguageLabel, targetLanguageLabel, mode = "standard" }) {
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [permissionStatus, setPermissionStatus] = useState("unknown");
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [detectedText, setDetectedText] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [latestAudioUrl, setLatestAudioUrl] = useState(null);
  const [error, setError] = useState(null);

  const chunkTimerRef = useRef(null);
  const stopRequestedRef = useRef(false);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const webAudioContextRef = useRef(null);
  const webAudioSourceRef = useRef(null);
  const webSilenceFrameRef = useRef(null);
  const playbackQueueRef = useRef([]);
  const isPlayingRef = useRef(false);
  const chunkInFlightRef = useRef(false);
  const webStopPromiseRef = useRef(null);
  const hasSpeechRef = useRef(false);
  const silenceStartedAtRef = useRef(null);

  const clearSilenceMonitoring = useCallback(() => {
    hasSpeechRef.current = false;
    silenceStartedAtRef.current = null;

    if (webSilenceFrameRef.current && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(webSilenceFrameRef.current);
      webSilenceFrameRef.current = null;
    }

    if (webAudioSourceRef.current) {
      try {
        webAudioSourceRef.current.disconnect();
      } catch {}
      webAudioSourceRef.current = null;
    }

    if (webAudioContextRef.current) {
      webAudioContextRef.current.close().catch(() => {});
      webAudioContextRef.current = null;
    }
  }, []);

  const playNativeAudio = useCallback(async (url) => {
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });

    const player = createAudioPlayer({ uri: url });
    player.volume = 1;
    player.play();

    const startedAt = Date.now();
    while (Date.now() - startedAt < 30000) {
      await sleep(250);
      if (player.duration > 0 && player.currentTime >= player.duration - 0.1) break;
      if (!player.playing && player.currentTime > 0.1) break;
    }

    player.remove();
  }, []);

  const enqueueAudio = useCallback(
    async (audioUrl) => {
      if (!audioUrl) return;

      playbackQueueRef.current.push(audioUrl);
      if (isPlayingRef.current) return;

      isPlayingRef.current = true;
      setSpeaking(true);

      try {
        while (playbackQueueRef.current.length > 0) {
          const url = playbackQueueRef.current.shift();

          if (isWeb) {
            const audio = typeof window !== "undefined" ? new window.Audio(url) : new Audio(url);
            audio.crossOrigin = "anonymous";
            audio.playsInline = true;
            audio.muted = false;
            audio.volume = 1;

            await new Promise((resolve, reject) => {
              audio.onended = resolve;
              audio.onerror = () => reject(new Error("Audio playback failed"));
              const playPromise = audio.play();
              if (playPromise?.catch) playPromise.catch(reject);
            });
          } else {
            await playNativeAudio(url);
          }
        }
      } catch (e) {
        setError(e?.message || String(e));
      } finally {
        setSpeaking(false);
        isPlayingRef.current = false;
      }
    },
    [playNativeAudio]
  );

  const stopLiveRecording = useCallback(async () => {
    stopRequestedRef.current = true;
    clearSilenceMonitoring();

    if (chunkTimerRef.current) {
      clearTimeout(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }

    if (isWeb) {
      if (mediaRecorderRef.current?.state === "recording") {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    } else if (audioRecorder.isRecording) {
      try {
        await audioRecorder.stop();
      } catch {}
    }

    setListening(false);
    setProcessing(false);
  }, [audioRecorder, clearSilenceMonitoring]);

  const finalizeChunk = useCallback(
    async (recording) => {
      if (!recording) return;
      if (chunkInFlightRef.current) {
        console.log("Translation request already running; ignoring duplicate finalize");
        return;
      }

      chunkInFlightRef.current = true;
      try {
        setProcessing(true);
        setError(null);

        const uri =
          isWeb || recording instanceof Blob
            ? recording
            : typeof recording === "string"
              ? recording
              : recording.uri || recording.url || recording.getURI?.();

        if (!uri) {
          setError("Recording failed: no audio URI");
          return;
        }

        const targetLanguageCode = toSafeTargetLanguageCode(targetLanguageLabel);
        const sourceLanguageCode = sourceLanguageLabel ? CODE_TO_LANG[sourceLanguageLabel] : null;

        console.log("Recording URI:", uri);
        console.log("Target Language:", targetLanguageCode);
        console.log("Speaker Language Hint:", sourceLanguageCode || "none");

        const payload = await postSpeechTranslateTts({
          audioUri: uri,
          detectedLanguageHint: sourceLanguageCode,
          targetLanguage: targetLanguageCode,
          mode,
        });

        if (payload?.detectedText) setDetectedText(payload.detectedText);
        if (payload?.detectedLanguageName) setDetectedLanguage(payload.detectedLanguageName);
        else if (payload?.detectedLanguage) setDetectedLanguage(payload.detectedLanguage);
        else if (sourceLanguageLabel) setDetectedLanguage(sourceLanguageLabel);
        if (payload?.translatedText) setTranslatedText(payload.translatedText);

        if (payload?.audioUrl) {
          setLatestAudioUrl(payload.audioUrl);
          await enqueueAudio(payload.audioUrl);
        } else if (payload?.meta?.skipped) {
          setError("No speech detected. Please speak louder or longer.");
        }
      } catch (e) {
        setError(e?.message || String(e));
      } finally {
        chunkInFlightRef.current = false;
        setProcessing(false);
      }
    },
    [enqueueAudio, mode, sourceLanguageLabel, targetLanguageLabel]
  );

  const playAudio = useCallback(async () => {
    if (latestAudioUrl) await enqueueAudio(latestAudioUrl);
  }, [enqueueAudio, latestAudioUrl]);

  const stopAll = useCallback(async () => {
    console.log(isWeb ? "[WEB] Stopping" : "[NATIVE] Stopping");
    stopRequestedRef.current = true;
    clearSilenceMonitoring();
    setListening(false);

    if (chunkTimerRef.current) {
      clearTimeout(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }

    if (isWeb) {
      if (mediaRecorderRef.current?.state === "recording") {
        webStopPromiseRef.current = new Promise((resolve) => {
          const recorder = mediaRecorderRef.current;
          const previousOnStop = recorder.onstop;
          recorder.onstop = async (event) => {
            if (typeof previousOnStop === "function") await previousOnStop.call(recorder, event);
            resolve();
          };
        });
        mediaRecorderRef.current.stop();
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (webStopPromiseRef.current) {
        await webStopPromiseRef.current;
        webStopPromiseRef.current = null;
      }
    } else {
      try {
        if (audioRecorder.isRecording) {
          await audioRecorder.stop();
          const uri = audioRecorder.uri;
          if (uri) await finalizeChunk(uri);
        }
      } catch (e) {
        setError(e?.message || String(e));
      }
    }

    setListening(false);
    stopRequestedRef.current = false;
  }, [audioRecorder, clearSilenceMonitoring, finalizeChunk]);

  const handleVoiceLevel = useCallback(
    (isSpeaking, durationMillis = 0) => {
      if (stopRequestedRef.current || chunkInFlightRef.current) return;
      if (durationMillis < MIN_RECORDING_BEFORE_SILENCE_MS) return;

      if (isSpeaking) {
        hasSpeechRef.current = true;
        silenceStartedAtRef.current = null;
        return;
      }

      if (!hasSpeechRef.current) return;

      const now = Date.now();
      if (!silenceStartedAtRef.current) {
        silenceStartedAtRef.current = now;
        return;
      }

      if (now - silenceStartedAtRef.current >= AUTO_STOP_AFTER_SILENCE_MS) {
        stopAll();
      }
    },
    [stopAll]
  );

  const startWebSilenceDetection = useCallback(
    (stream) => {
      if (typeof window === "undefined") return;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass || typeof requestAnimationFrame !== "function") return;

      const audioContext = new AudioContextClass();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContext.resume?.().catch(() => {});

      webAudioContextRef.current = audioContext;
      webAudioSourceRef.current = source;

      const samples = new Uint8Array(analyser.fftSize);
      const startedAt = Date.now();

      const monitor = () => {
        if (stopRequestedRef.current) return;

        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i += 1) {
          const normalized = (samples[i] - 128) / 128;
          sum += normalized * normalized;
        }

        const rms = Math.sqrt(sum / samples.length);
        handleVoiceLevel(rms >= WEB_SPEECH_RMS_THRESHOLD, Date.now() - startedAt);
        webSilenceFrameRef.current = requestAnimationFrame(monitor);
      };

      monitor();
    },
    [handleVoiceLevel]
  );

  const start = useCallback(
    async ({ maxRecordingMs = DEFAULT_MAX_RECORDING_MS } = {}) => {
      console.log(isWeb ? "[WEB] Starting web recording..." : "[NATIVE] Starting native recording...");
      clearSilenceMonitoring();
      setError(null);
      stopRequestedRef.current = false;
      setDetectedText("");
      setDetectedLanguage("");
      setTranslatedText("");
      playbackQueueRef.current = [];

      if (isWeb) {
        try {
          if (!hasWebAudioRecordingSupport) {
            throw new Error("Web audio recording is unavailable in this browser.");
          }

          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;
          startWebSilenceDetection(stream);
          setPermissionStatus("granted");

          mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
          audioChunksRef.current = [];
          mediaRecorderRef.current.ondataavailable = (e) => {
            if (e.data?.size) audioChunksRef.current.push(e.data);
          };
          mediaRecorderRef.current.onstop = async () => {
            const chunks = audioChunksRef.current;
            audioChunksRef.current = [];
            if (chunks.length > 0) {
              await finalizeChunk(new Blob(chunks, { type: chunks[0]?.type || "audio/webm" }));
            }
          };
          mediaRecorderRef.current.start();
          setListening(true);
        } catch (e) {
          setPermissionStatus("denied");
          setError(e?.message || String(e));
          return;
        }
      } else {
        try {
          await setAudioModeAsync({
            allowsRecording: true,
            playsInSilentMode: true,
          });

          const perm = await AudioModule.requestRecordingPermissionsAsync();
          const granted = perm.granted || perm.status === "granted";
          setPermissionStatus(granted ? "granted" : perm.status || "denied");
          console.log("[NATIVE] Mic permission:", granted ? "granted" : perm.status);

          if (!granted) {
            setError("Microphone permission not granted");
            return;
          }

          await audioRecorder.prepareToRecordAsync();
          audioRecorder.record();
          setListening(true);
          console.log("[NATIVE] Recording started, listening for audio...");
        } catch (e) {
          setError(e?.message || String(e));
          return;
        }
      }

      chunkTimerRef.current = setTimeout(() => {
        if (!stopRequestedRef.current) stopAll();
      }, maxRecordingMs);
    },
    [audioRecorder, clearSilenceMonitoring, finalizeChunk, startWebSilenceDetection, stopAll]
  );

  useEffect(() => {
    return () => {
      stopLiveRecording();
    };
  }, [stopLiveRecording]);

  return {
    permissionStatus,
    listening,
    processing,
    speaking,
    detectedText,
    detectedLanguage,
    translatedText,
    latestAudioUrl,
    error,
    start,
    stop: stopAll,
    playAudio,
  };
}
