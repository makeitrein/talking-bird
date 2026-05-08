import { useEffect, useRef, useState } from "react";

type MouthShape = "closed" | "small" | "medium" | "wide";

interface TalkingBirdProps {
  src: string;
  width?: number;
  autoPlay?: boolean;
  loop?: boolean;
  /** Smoothing factor for amplitude follower (0..1). Higher = snappier. */
  responsiveness?: number;
}

function amplitudeToShape(amp: number): MouthShape {
  if (amp < 0.04) return "closed";
  if (amp < 0.12) return "small";
  if (amp < 0.22) return "medium";
  return "wide";
}

function Beak({ shape }: { shape: MouthShape }) {
  // Beak pivots around the hinge at (100, 110). Upper beak rotates up as mouth opens.
  const openAngle = {
    closed: 0,
    small: -8,
    medium: -18,
    wide: -30,
  }[shape];

  const tongueOpen = {
    closed: 0,
    small: 2,
    medium: 5,
    wide: 9,
  }[shape];

  return (
    <g>
      {/* Lower beak (static) */}
      <path
        d="M 100 110 L 150 118 Q 158 122 150 128 L 100 126 Z"
        fill="#f5a623"
        stroke="#b8730d"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {/* Inner mouth (visible when open) */}
      {shape !== "closed" && (
        <path
          d={`M 100 110 L 148 ${118 - tongueOpen} L 148 ${118 + tongueOpen} Z`}
          fill="#7a1f1f"
        />
      )}
      {/* Upper beak — rotates around hinge */}
      <g
        style={{
          transform: `rotate(${openAngle}deg)`,
          transformOrigin: "100px 110px",
          transition: "transform 60ms linear",
        }}
      >
        <path
          d="M 100 110 L 150 108 Q 158 104 150 100 L 105 96 Q 100 100 100 110 Z"
          fill="#f5b942"
          stroke="#b8730d"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

function BirdSVG({ shape, width }: { shape: MouthShape; width: number }) {
  return (
    <svg
      viewBox="0 0 220 220"
      width={width}
      height={width}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Body */}
      <ellipse cx="110" cy="150" rx="70" ry="55" fill="#4ea8de" />
      {/* Wing */}
      <path
        d="M 130 130 Q 170 140 165 180 Q 130 175 120 150 Z"
        fill="#3a82b3"
      />
      {/* Head */}
      <circle cx="95" cy="95" r="55" fill="#5cb8ee" />
      {/* Eye white */}
      <circle cx="80" cy="85" r="14" fill="white" />
      {/* Pupil */}
      <circle cx="83" cy="87" r="7" fill="#1a1a1a" />
      <circle cx="85" cy="85" r="2" fill="white" />
      {/* Cheek blush */}
      <circle cx="60" cy="105" r="6" fill="#ff9bb3" opacity={0.5} />
      {/* Feet */}
      <line
        x1="90"
        y1="200"
        x2="85"
        y2="215"
        stroke="#b8730d"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <line
        x1="115"
        y1="200"
        x2="120"
        y2="215"
        stroke="#b8730d"
        strokeWidth={3}
        strokeLinecap="round"
      />
      {/* Beak */}
      <Beak shape={shape} />
    </svg>
  );
}

export function TalkingBird({
  src,
  width = 280,
  autoPlay = false,
  loop = false,
  responsiveness = 0.4,
}: TalkingBirdProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const envelopeRef = useRef(0);

  const [shape, setShape] = useState<MouthShape>("closed");
  const [playing, setPlaying] = useState(false);

  // Lazily wire up the audio graph on first play (browsers require user gesture).
  function ensureGraph() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!ctxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.6;
      const source = ctx.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;
    }
    if (ctxRef.current.state === "suspended") {
      void ctxRef.current.resume();
    }
  }

  function tick() {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const buf = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(buf);

    // RMS over the time-domain buffer (centered at 128).
    let sumSq = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = (buf[i]! - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / buf.length);

    // One-pole envelope follower for stability.
    envelopeRef.current =
      envelopeRef.current * (1 - responsiveness) + rms * responsiveness;

    setShape((prev) => {
      const next = amplitudeToShape(envelopeRef.current);
      return next === prev ? prev : next;
    });

    rafRef.current = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    envelopeRef.current = 0;
    setShape("closed");
  }

  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      void ctxRef.current?.close();
    };
  }, []);

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
      }}
    >
      <BirdSVG shape={shape} width={width} />
      <audio
        ref={audioRef}
        src={src}
        controls
        autoPlay={autoPlay}
        loop={loop}
        crossOrigin="anonymous"
        onPlay={() => {
          ensureGraph();
          setPlaying(true);
          startLoop();
        }}
        onPause={() => {
          setPlaying(false);
          stopLoop();
        }}
        onEnded={() => {
          setPlaying(false);
          stopLoop();
        }}
      />
      <span style={{ fontSize: 12, opacity: 0.6 }}>
        {playing ? `mouth: ${shape}` : "press play"}
      </span>
    </div>
  );
}

export default TalkingBird;
