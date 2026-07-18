import { useCallback, useEffect, useRef, useState } from "react";

const hasWebAudioRecordingSupport =
  typeof navigator !== "undefined" &&
  navigator.mediaDevices &&
  typeof navigator.mediaDevices.getUserMedia === "function" &&
  typeof MediaRecorder !== "undefined";

/**
 * Web-compatible audio recorder using MediaRecorder API
 * Used only on web platform
 */
export function useWebAudioRecorder() {
  const [permissionStatus, setPermissionStatus] = useState("unknown");
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const chunkTimerRef = useRef(null);
  const stopRequestedRef = useRef(false);

  const recordChunk = useCallback(async () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") {
      return null;
    }

    return new Promise((resolve) => {
      const chunks = [];
      const tempRecorder = new MediaRecorder(streamRef.current, {
        mimeType: "audio/webm;codecs=opus",
      });

      tempRecorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      tempRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            uri: reader.result,
            blob,
            type: "audio/webm",
          });
        };
        reader.readAsDataURL(blob);
      };

      tempRecorder.start();
      setTimeout(() => tempRecorder.stop(), 2000);
    });
  }, []);

  const start = useCallback(async ({ chunkMs = 2000 } = {}) => {
    console.log("🎤 [WEB] Starting web audio recording...");
    stopRequestedRef.current = false;

    try {
      if (!hasWebAudioRecordingSupport) {
        throw new Error(
          "Web audio recording is unavailable in this browser. Please use a modern browser or the native Expo app."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setPermissionStatus("granted");
      console.log("🔐 [WEB] Microphone permission granted");

      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.start();
      console.log("✅ [WEB] Recording started");
      setListening(true);

      // Chunk timer: every 2 seconds, create a new recording
      chunkTimerRef.current = setInterval(async () => {
        if (stopRequestedRef.current) return;
        console.log("⏱️ [WEB] Chunk timer fired");
        setProcessing(true);
        await recordChunk();
        setProcessing(false);
      }, chunkMs);
    } catch (e) {
      console.error("❌ [WEB] Error starting recording:", e);
      setPermissionStatus("denied");
    }
  }, [recordChunk]);

  const stop = useCallback(async () => {
    console.log("⏹️ [WEB] Stopping recording");
    stopRequestedRef.current = true;

    if (chunkTimerRef.current) {
      clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    setListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    permissionStatus,
    listening,
    processing,
    speakingAudio: null,
    recordChunk,
    start,
    stop,
  };
}
