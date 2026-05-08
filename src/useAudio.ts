import { useEffect, useRef, useState } from "react";

export interface UseAudioResult {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  analyser: AnalyserNode | null;
  playing: boolean;
  audioProps: {
    ref: React.RefObject<HTMLAudioElement | null>;
    onPlay: () => void;
    onPause: () => void;
    onEnded: () => void;
    crossOrigin: "anonymous";
  };
}

export function useAudio(): UseAudioResult {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [playing, setPlaying] = useState(false);

  function ensureGraph() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!ctxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      const node = ctx.createAnalyser();
      node.fftSize = 1024;
      node.smoothingTimeConstant = 0.6;
      const source = ctx.createMediaElementSource(audio);
      source.connect(node);
      node.connect(ctx.destination);
      ctxRef.current = ctx;
      sourceRef.current = source;
      setAnalyser(node);
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
  }

  useEffect(
    () => () => {
      void ctxRef.current?.close();
    },
    [],
  );

  return {
    audioRef,
    analyser,
    playing,
    audioProps: {
      ref: audioRef,
      crossOrigin: "anonymous",
      onPlay: () => {
        ensureGraph();
        setPlaying(true);
      },
      onPause: () => setPlaying(false),
      onEnded: () => setPlaying(false),
    },
  };
}
