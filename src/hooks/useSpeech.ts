import { useEffect, useState } from "react";
import { playSpeech, stopSpeech, subscribeSpeech } from "@/lib/tts/voice";

export type SpeechState = {
  speakingId: string | null;
  amplitude: number;
  loadingId: string | null;
  errorId: string | null;
};

export function useSpeech() {
  const [state, setState] = useState<SpeechState>({
    speakingId: null,
    amplitude: 0,
    loadingId: null,
    errorId: null,
  });

  useEffect(() => {
    return subscribeSpeech(({ speaking, amplitude, id }) => {
      setState((s) => ({
        ...s,
        speakingId: speaking ? id : null,
        amplitude,
        loadingId: speaking ? null : s.loadingId,
      }));
    });
  }, []);

  async function speak(text: string, id: string, token: string) {
    setState((s) => ({ ...s, loadingId: id, errorId: null }));
    try {
      await playSpeech(text, id, token);
    } catch {
      setState((s) => ({ ...s, loadingId: null, errorId: id }));
    }
  }

  function stop() {
    stopSpeech();
    setState((s) => ({ ...s, loadingId: null }));
  }

  return { ...state, speak, stop };
}
