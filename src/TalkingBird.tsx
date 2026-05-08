import { useEffect, useRef, useState } from "react";

type MouthShape = "closed" | "small" | "medium" | "wide";

interface TalkingBirdProps {
  analyser: AnalyserNode | null;
  playing: boolean;
  width?: number;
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
  const openAngle = { closed: 0, small: -8, medium: -18, wide: -30 }[shape];
  const tongueOpen = { closed: 0, small: 2, medium: 5, wide: 9 }[shape];

  return (
    <g>
      <path
        d="M 100 110 L 150 118 Q 158 122 150 128 L 100 126 Z"
        fill="#f5a623"
        stroke="#b8730d"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {shape !== "closed" && (
        <path
          d={`M 100 110 L 148 ${118 - tongueOpen} L 148 ${118 + tongueOpen} Z`}
          fill="#7a1f1f"
        />
      )}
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
    <svg viewBox="0 0 220 220" width={width} height={width} xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="110" cy="150" rx="70" ry="55" fill="#4ea8de" />
      <path d="M 130 130 Q 170 140 165 180 Q 130 175 120 150 Z" fill="#3a82b3" />
      <circle cx="95" cy="95" r="55" fill="#5cb8ee" />
      <circle cx="80" cy="85" r="14" fill="white" />
      <circle cx="83" cy="87" r="7" fill="#1a1a1a" />
      <circle cx="85" cy="85" r="2" fill="white" />
      <circle cx="60" cy="105" r="6" fill="#ff9bb3" opacity={0.5} />
      <line x1="90" y1="200" x2="85" y2="215" stroke="#b8730d" strokeWidth={3} strokeLinecap="round" />
      <line x1="115" y1="200" x2="120" y2="215" stroke="#b8730d" strokeWidth={3} strokeLinecap="round" />
      <Beak shape={shape} />
    </svg>
  );
}

export function TalkingBird({
  analyser,
  playing,
  width = 280,
  responsiveness = 0.4,
}: TalkingBirdProps) {
  const rafRef = useRef<number | null>(null);
  const envelopeRef = useRef(0);
  const [shape, setShape] = useState<MouthShape>("closed");

  useEffect(() => {
    if (!analyser || !playing) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      envelopeRef.current = 0;
      setShape("closed");
      return;
    }

    const buf = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i]! - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      envelopeRef.current =
        envelopeRef.current * (1 - responsiveness) + rms * responsiveness;
      setShape((prev) => {
        const next = amplitudeToShape(envelopeRef.current);
        return next === prev ? prev : next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [analyser, playing, responsiveness]);

  return <BirdSVG shape={shape} width={width} />;
}

export default TalkingBird;
