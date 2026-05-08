import { useEffect, useRef } from "react";

interface TalkingRobotProps {
  analyser: AnalyserNode | null;
  playing: boolean;
  width?: number;
}

// Mouth window. Robot face is drawn in a 220x220 viewBox.
const MOUTH = { x: 60, y: 138, w: 100, h: 34, cx: 110, cy: 155 };
const SAMPLES = 56;

// Builds the resting mouth: a gentle smile curve.
function smilePoints(): string {
  const pts: string[] = [];
  const halfH = MOUTH.h / 2;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / (SAMPLES - 1); // 0..1
    const x = MOUTH.x + t * MOUTH.w;
    // parabola dipping down at center, up at edges -> smile
    const dip = (1 - 4 * (t - 0.5) * (t - 0.5)) * (halfH * 0.55);
    const y = MOUTH.cy + dip;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function TalkingRobot({ analyser, playing, width = 280 }: TalkingRobotProps) {
  const pathRef = useRef<SVGPolylineElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const rest = () => {
      if (pathRef.current) pathRef.current.setAttribute("points", smilePoints());
    };

    if (!analyser || !playing) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      rest();
      return;
    }

    const buf = new Uint8Array(analyser.fftSize);
    const stride = Math.max(1, Math.floor(buf.length / SAMPLES));

    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      const pts: string[] = [];
      const halfH = MOUTH.h / 2;
      for (let i = 0; i < SAMPLES; i++) {
        const v = (buf[i * stride]! - 128) / 128; // -1..1
        const x = MOUTH.x + (i / (SAMPLES - 1)) * MOUTH.w;
        const y = MOUTH.cy + v * halfH;
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      if (pathRef.current) pathRef.current.setAttribute("points", pts.join(" "));
      rafRef.current = requestAnimationFrame(tick);
    };
    // initialize so first paint isn't a flat line
    rest();
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [analyser, playing]);

  return (
    <svg viewBox="0 0 220 220" width={width} height={width} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="robot-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff5e6" />
          <stop offset="100%" stopColor="#ffd9b3" />
        </linearGradient>
        <radialGradient id="cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9bb3" stopOpacity={0.9} />
          <stop offset="100%" stopColor="#ff9bb3" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Antenna with heart-bulb */}
      <line x1="110" y1="32" x2="110" y2="50" stroke="#c79a78" strokeWidth={3} strokeLinecap="round" />
      <path
        d="M 110 22 C 105 16, 98 18, 100 26 C 102 32, 110 36, 110 36 C 110 36, 118 32, 120 26 C 122 18, 115 16, 110 22 Z"
        fill="#ff7aa2"
      >
        <animateTransform
          attributeName="transform"
          type="scale"
          values="1;1.12;1"
          dur="1.6s"
          repeatCount="indefinite"
          additive="sum"
        />
      </path>

      {/* Headphone-style "ears" */}
      <rect x="20" y="100" width="22" height="36" rx="8" fill="#ffb27a" />
      <rect x="178" y="100" width="22" height="36" rx="8" fill="#ffb27a" />

      {/* Head — rounded, warm */}
      <rect x="40" y="50" width="140" height="150" rx="36" fill="url(#robot-body)" stroke="#e8b88a" strokeWidth={2} />

      {/* Inner face panel — soft cream */}
      <rect x="52" y="62" width="116" height="126" rx="26" fill="#fff8ef" />

      {/* Cheek blush */}
      <ellipse cx="68" cy="140" rx="14" ry="9" fill="url(#cheek)" />
      <ellipse cx="152" cy="140" rx="14" ry="9" fill="url(#cheek)" />

      {/* Eyes — big friendly with sparkle and slow blink */}
      <g>
        <circle cx="86" cy="108" r="13" fill="#2b2b2b" />
        <circle cx="86" cy="108" r="11" fill="#3a3a3a" />
        <circle cx="89" cy="104" r="4" fill="white" />
        <circle cx="83" cy="112" r="2" fill="white" opacity={0.8} />
        {/* blink */}
        <rect x="73" y="108" width="26" height="0" fill="#fff8ef">
          <animate attributeName="height" values="0;0;14;0;0" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
          <animate attributeName="y" values="108;108;101;108;108" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
        </rect>
      </g>
      <g>
        <circle cx="134" cy="108" r="13" fill="#2b2b2b" />
        <circle cx="134" cy="108" r="11" fill="#3a3a3a" />
        <circle cx="137" cy="104" r="4" fill="white" />
        <circle cx="131" cy="112" r="2" fill="white" opacity={0.8} />
        <rect x="121" y="108" width="26" height="0" fill="#fff8ef">
          <animate attributeName="height" values="0;0;14;0;0" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
          <animate attributeName="y" values="108;108;101;108;108" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
        </rect>
      </g>

      {/* Waveform mouth — no harsh black screen, just the line on the cream face */}
      <polyline
        ref={pathRef}
        points={smilePoints()}
        fill="none"
        stroke="#ff7aa2"
        strokeWidth={2.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default TalkingRobot;
