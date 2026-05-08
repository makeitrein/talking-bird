import { useEffect, useRef, useState } from "react";

/**
 * Synthesizes "Charlie Brown teacher"-style babble. Two oscillators (square +
 * detuned saw) through a resonant bandpass that sweeps per syllable to fake
 * vowel formants. Brighter than a single dark lowpass so it doesn't sound muffled.
 */
export function useBabble() {
  const ctxRef = useRef<AudioContext | null>(null);
  const stopFnRef = useRef<(() => void) | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [playing, setPlaying] = useState(false);

  const start = () => {
    if (stopFnRef.current) return;
    let ctx = ctxRef.current;
    if (!ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new Ctx();
      ctxRef.current = ctx;
    }
    if (ctx.state === "suspended") void ctx.resume();

    const oscA = ctx.createOscillator();
    oscA.type = "square";
    oscA.frequency.value = 150;
    const oscB = ctx.createOscillator();
    oscB.type = "sawtooth";
    oscB.frequency.value = 150;
    oscB.detune.value = 7;

    const formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.value = 1400;
    formant.Q.value = 2.2;

    const tilt = ctx.createBiquadFilter();
    tilt.type = "highshelf";
    tilt.frequency.value = 2000;
    tilt.gain.value = 4;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    const master = ctx.createGain();
    master.gain.value = 0.22;

    const analyserNode = ctx.createAnalyser();
    analyserNode.fftSize = 1024;
    analyserNode.smoothingTimeConstant = 0.55;

    oscA.connect(formant);
    oscB.connect(formant);
    formant.connect(tilt);
    tilt.connect(gain);
    gain.connect(master);
    master.connect(analyserNode);
    analyserNode.connect(ctx.destination);

    oscA.start();
    oscB.start();

    // Vowel formant centers (Hz). Pick one per syllable.
    const vowels = [780, 1100, 1400, 1900, 2400];

    let nextTime = ctx.currentTime + 0.05;
    const scheduleSyllable = (t: number) => {
      const dur = 0.14 + Math.random() * 0.16;
      const pitch = 110 + Math.random() * 90;
      const pitch2 = pitch + (Math.random() * 60 - 30);
      const vowelStart = vowels[Math.floor(Math.random() * vowels.length)]!;
      const vowelEnd = vowels[Math.floor(Math.random() * vowels.length)]!;

      oscA.frequency.setValueAtTime(pitch, t);
      oscA.frequency.linearRampToValueAtTime(pitch2, t + dur);
      oscB.frequency.setValueAtTime(pitch, t);
      oscB.frequency.linearRampToValueAtTime(pitch2, t + dur);

      formant.frequency.setValueAtTime(vowelStart, t);
      formant.frequency.linearRampToValueAtTime(vowelEnd, t + dur);

      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.85, t + 0.025);
      gain.gain.linearRampToValueAtTime(0.6, t + dur * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return dur;
    };

    const tick = window.setInterval(() => {
      if (!ctx) return;
      while (nextTime < ctx.currentTime + 0.4) {
        const dur = scheduleSyllable(nextTime);
        nextTime += dur + 0.02 + Math.random() * 0.05;
        if (Math.random() < 0.18) nextTime += 0.25 + Math.random() * 0.2;
      }
    }, 80);

    stopFnRef.current = () => {
      window.clearInterval(tick);
      try {
        oscA.stop();
        oscB.stop();
      } catch {}
      oscA.disconnect();
      oscB.disconnect();
      formant.disconnect();
      tilt.disconnect();
      gain.disconnect();
      master.disconnect();
      analyserNode.disconnect();
    };

    setAnalyser(analyserNode);
    setPlaying(true);
  };

  const stop = () => {
    stopFnRef.current?.();
    stopFnRef.current = null;
    setPlaying(false);
  };

  useEffect(
    () => () => {
      stopFnRef.current?.();
      void ctxRef.current?.close();
    },
    [],
  );

  return { analyser, playing, start, stop };
}
