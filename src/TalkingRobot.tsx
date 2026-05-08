import { useEffect, useRef } from "react";
import { motion } from "motion/react";

interface TalkingRobotProps {
  analyser?: AnalyserNode | null;
  playing?: boolean;
  /** Drive the mouth synthetically when there's no real audio. */
  talking?: boolean;
  /** Show a pen in the right hand. */
  holdingPen?: boolean;
  /** Crank up the body bob + arm swing. */
  dancing?: boolean;
  width?: number;
}

const VB_W = 220;
const VB_H = 360;
const MOUTH = { x: 60, y: 138, w: 100, h: 34, cy: 155 };
const SAMPLES = 56;

function smilePoints(): string {
  const pts: string[] = [];
  const halfH = MOUTH.h / 2;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / (SAMPLES - 1);
    const x = MOUTH.x + t * MOUTH.w;
    const dip = (1 - 4 * (t - 0.5) * (t - 0.5)) * (halfH * 0.55);
    const y = MOUTH.cy + dip;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

// SVG inner-part transforms still rely on CSS for transform-box: view-box
// so origin coordinates are in user space.
const SVG_PIVOTS = `
.bot-svg .arm-l, .bot-svg .arm-r, .bot-svg .head { transform-box: view-box; }
.bot-svg .arm-l { transform-origin: 49px 220px; }
.bot-svg .arm-r { transform-origin: 171px 220px; }
.bot-svg .head  { transform-origin: 110px 200px; }
@media (prefers-reduced-motion) { .bot-svg * { animation: none !important; } }
`;

export function TalkingRobot({
  analyser,
  playing = false,
  talking = false,
  holdingPen = false,
  dancing = false,
  width = 280,
}: TalkingRobotProps) {
  const pathRef = useRef<SVGPolylineElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const rest = () => {
      if (pathRef.current) pathRef.current.setAttribute("points", smilePoints());
    };
    const stop = () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
    const halfH = MOUTH.h / 2;

    if (analyser && playing) {
      const buf = new Uint8Array(analyser.fftSize);
      const stride = Math.max(1, Math.floor(buf.length / SAMPLES));
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          const d = (buf[i]! - 128) / 128;
          sumSq += d * d;
        }
        const rms = Math.sqrt(sumSq / buf.length);
        const speak = Math.min(1, Math.max(0, (rms - 0.01) / 0.08));
        const pts: string[] = [];
        for (let i = 0; i < SAMPLES; i++) {
          const t = i / (SAMPLES - 1);
          const v = (buf[i * stride]! - 128) / 128;
          const x = MOUTH.x + t * MOUTH.w;
          const smileY = MOUTH.cy + (1 - 4 * (t - 0.5) * (t - 0.5)) * (halfH * 0.55);
          const waveY = MOUTH.cy + v * halfH;
          const y = smileY * (1 - speak) + waveY * speak;
          pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        }
        if (pathRef.current) pathRef.current.setAttribute("points", pts.join(" "));
        rafRef.current = requestAnimationFrame(tick);
      };
      rest();
      rafRef.current = requestAnimationFrame(tick);
      return stop;
    }

    if (talking) {
      const tick = () => {
        const t = performance.now() / 1000;
        const gate = Math.max(0, Math.sin(t * 6.5)) * (0.5 + 0.5 * Math.sin(t * 1.7 + 0.3));
        const speak = Math.min(1, Math.max(0, gate));
        const pts: string[] = [];
        for (let i = 0; i < SAMPLES; i++) {
          const u = i / (SAMPLES - 1);
          const x = MOUTH.x + u * MOUTH.w;
          const smileY = MOUTH.cy + (1 - 4 * (u - 0.5) * (u - 0.5)) * (halfH * 0.55);
          const wave =
            Math.sin(u * 18 + t * 13) * 0.55 + Math.sin(u * 31 - t * 9) * 0.3;
          const waveY = MOUTH.cy + wave * halfH * gate;
          const y = smileY * (1 - speak) + waveY * speak;
          pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        }
        if (pathRef.current) pathRef.current.setAttribute("points", pts.join(" "));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return stop;
    }

    rest();
    return stop;
  }, [analyser, playing, talking]);

  const bodyAnim = dancing
    ? { y: [0, -10, 0, -10, 0], rotate: [-3, 0, 3, 0, -3], x: [-5, 0, 5, 0, -5] }
    : { y: [0, -3, 0], rotate: [-0.4, 0.4, -0.4], x: 0 };
  const bodyTransition = dancing
    ? { duration: 0.5, repeat: Infinity, ease: "easeInOut" as const }
    : { duration: 2.6, repeat: Infinity, ease: "easeInOut" as const };
  const headAnim = dancing
    ? { rotate: [-5, 5, -5] }
    : { rotate: 0 };
  const headTransition = dancing
    ? { duration: 1, repeat: Infinity, ease: "easeInOut" as const }
    : { duration: 0.4 };
  const armLAnim = dancing
    ? { rotate: [-15, 35, -15] }
    : { rotate: [-2, 3, -2] };
  const armRAnim = dancing
    ? { rotate: [15, -35, 15] }
    : { rotate: [2, -3, 2] };
  const armTransition = {
    duration: dancing ? 0.5 : 3.2,
    repeat: Infinity,
    ease: "easeInOut" as const,
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <style>{SVG_PIVOTS}</style>

      <motion.div
        animate={dancing ? { scaleX: [1, 0.82, 1] } : { scaleX: 1 }}
        transition={dancing ? { duration: 0.5, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
        style={{
          position: "absolute",
          bottom: -6,
          left: "50%",
          x: "-50%",
          width: width * 0.7,
          height: 14,
          borderRadius: "50%",
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0.55), rgba(0,0,0,0) 70%)",
          filter: "blur(2px)",
          transformOrigin: "center",
        }}
      />

      <motion.div
        animate={bodyAnim}
        transition={bodyTransition}
        style={{ display: "inline-block", transformOrigin: "50% 100%", willChange: "transform" }}
      >
        <svg
          className="bot-svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          width={width}
          height={(width * VB_H) / VB_W}
          xmlns="http://www.w3.org/2000/svg"
          style={{ overflow: "visible", filter: "drop-shadow(0 12px 14px rgba(0,0,0,0.35))" }}
        >
          <defs>
            <linearGradient id="robot-body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff5e6" />
              <stop offset="100%" stopColor="#ffd9b3" />
            </linearGradient>
            <linearGradient id="robot-body-shade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(120,70,30,0.28)" />
              <stop offset="35%" stopColor="rgba(120,70,30,0)" />
              <stop offset="65%" stopColor="rgba(120,70,30,0)" />
              <stop offset="100%" stopColor="rgba(120,70,30,0.32)" />
            </linearGradient>
            <linearGradient id="robot-torso" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffe6c8" />
              <stop offset="100%" stopColor="#ffb887" />
            </linearGradient>
            <linearGradient id="torso-shade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(120,70,30,0.32)" />
              <stop offset="30%" stopColor="rgba(120,70,30,0)" />
              <stop offset="70%" stopColor="rgba(120,70,30,0)" />
              <stop offset="100%" stopColor="rgba(120,70,30,0.38)" />
            </linearGradient>
            <radialGradient id="head-hilite" cx="32%" cy="22%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
            <radialGradient id="cheek" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff9bb3" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#ff9bb3" stopOpacity={0} />
            </radialGradient>
            <linearGradient id="arm-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffc89a" />
              <stop offset="55%" stopColor="#ffb27a" />
              <stop offset="100%" stopColor="#d8895a" />
            </linearGradient>
            <radialGradient id="hand-grad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fff8ef" />
              <stop offset="100%" stopColor="#e8b88a" />
            </radialGradient>
            <radialGradient id="eye-grad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#4a4a4a" />
              <stop offset="100%" stopColor="#1a1a1a" />
            </radialGradient>
          </defs>

          {/* ── BODY (drawn behind head so head sits on top) ── */}
          {/* Legs */}
          <g className="leg-l">
            <rect x="74" y="296" width="20" height="24" rx="6" fill="#d8895a" />
            <ellipse cx="84" cy="322" rx="18" ry="7" fill="#7a4f30" />
          </g>
          <g className="leg-r">
            <rect x="126" y="296" width="20" height="24" rx="6" fill="#d8895a" />
            <ellipse cx="136" cy="322" rx="18" ry="7" fill="#7a4f30" />
          </g>

          {/* Torso */}
          <g>
            <rect x="58" y="208" width="104" height="100" rx="24" fill="url(#robot-torso)" stroke="#b9824f" strokeWidth={2} />
            <rect x="58" y="208" width="104" height="100" rx="24" fill="url(#torso-shade)" />
            {/* chest panel */}
            <rect x="76" y="224" width="68" height="54" rx="12" fill="#fff8ef" stroke="#e8b88a" strokeWidth={1.5} />
            <rect x="76" y="224" width="68" height="14" rx="12" fill="#ffe9d2" />
            <circle cx="92" cy="252" r="4" fill="#ff7aa2">
              <animate attributeName="opacity" values="1;0.4;1" dur="1.4s" repeatCount="indefinite" />
            </circle>
            <circle cx="110" cy="252" r="4" fill="#ffd166">
              <animate attributeName="opacity" values="0.4;1;0.4" dur="1.4s" repeatCount="indefinite" />
            </circle>
            <circle cx="128" cy="252" r="4" fill="#7ec8a6">
              <animate attributeName="opacity" values="1;0.4;1" dur="1.4s" begin="0.7s" repeatCount="indefinite" />
            </circle>
            {/* belt */}
            <rect x="58" y="288" width="104" height="10" fill="#b9824f" opacity={0.55} />
            <circle cx="110" cy="293" r="3" fill="#ffd166" />
          </g>

          {/* Arms */}
          <motion.g className="arm-l" animate={armLAnim} transition={armTransition}>
            <rect x="38" y="216" width="22" height="62" rx="11" fill="url(#arm-grad)" stroke="#b9824f" strokeWidth={1.5} />
            <circle cx="49" cy="286" r="12" fill="url(#hand-grad)" stroke="#b9824f" strokeWidth={1.5} />
          </motion.g>
          <motion.g className="arm-r" animate={armRAnim} transition={armTransition}>
            <rect x="160" y="216" width="22" height="62" rx="11" fill="url(#arm-grad)" stroke="#b9824f" strokeWidth={1.5} />
            <circle cx="171" cy="286" r="12" fill="url(#hand-grad)" stroke="#b9824f" strokeWidth={1.5} />
            {holdingPen && (
              <g transform="translate(171 286) rotate(-35)">
                <rect x="-3.5" y="-32" width="7" height="46" rx="2.5" fill="#7ec8a6" />
                <rect x="-3.5" y="-32" width="7" height="10" fill="#5fae8a" />
                <rect x="-3.5" y="-12" width="7" height="2" fill="#3f8a68" />
                <polygon points="-3.5,14 3.5,14 0,24" fill="#2b2b2b" />
                <polygon points="-1,18 1,18 0,21" fill="#ff7aa2" />
              </g>
            )}
          </motion.g>

          {/* ── HEAD (group, rotates as one unit when dancing) ── */}
          <motion.g className="head" animate={headAnim} transition={headTransition}>
            {/* Antenna */}
            <line x1="110" y1="32" x2="110" y2="50" stroke="#a87650" strokeWidth={3} strokeLinecap="round" />
            <path
              d="M 110 22 C 105 16, 98 18, 100 26 C 102 32, 110 36, 110 36 C 110 36, 118 32, 120 26 C 122 18, 115 16, 110 22 Z"
              fill="#ff7aa2"
            >
              <animateTransform
                attributeName="transform"
                type="scale"
                values="1;1.18;1"
                dur="1.3s"
                repeatCount="indefinite"
                additive="sum"
              />
            </path>
            {/* heart sparkle */}
            <circle cx="106" cy="24" r="1.5" fill="white" opacity="0.9" />

            {/* Headphone "ears" */}
            <rect x="20" y="100" width="22" height="36" rx="8" fill="#d8895a" />
            <rect x="22" y="103" width="18" height="14" rx="6" fill="#ffb27a" />
            <rect x="178" y="100" width="22" height="36" rx="8" fill="#d8895a" />
            <rect x="180" y="103" width="18" height="14" rx="6" fill="#ffb27a" />

            {/* Head shell */}
            <rect x="40" y="50" width="140" height="150" rx="36" fill="url(#robot-body)" stroke="#b9824f" strokeWidth={2} />
            <rect x="40" y="50" width="140" height="150" rx="36" fill="url(#robot-body-shade)" />
            {/* glossy highlight */}
            <rect x="46" y="56" width="110" height="80" rx="30" fill="url(#head-hilite)" />
            {/* face panel */}
            <rect x="52" y="62" width="116" height="126" rx="26" fill="#fff8ef" />
            <rect x="52" y="62" width="116" height="20" rx="20" fill="#ffe9d2" opacity="0.7" />

            {/* Cheek blush */}
            <ellipse cx="68" cy="140" rx="14" ry="9" fill="url(#cheek)" />
            <ellipse cx="152" cy="140" rx="14" ry="9" fill="url(#cheek)" />

            {/* Eyes */}
            <g>
              <circle cx="86" cy="108" r="13" fill="url(#eye-grad)" />
              <circle cx="89" cy="104" r="4" fill="white" />
              <circle cx="83" cy="112" r="2" fill="white" opacity={0.8} />
              <rect x="73" y="108" width="26" height="0" fill="#fff8ef">
                <animate attributeName="height" values="0;0;14;0;0" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
                <animate attributeName="y" values="108;108;101;108;108" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
              </rect>
            </g>
            <g>
              <circle cx="134" cy="108" r="13" fill="url(#eye-grad)" />
              <circle cx="137" cy="104" r="4" fill="white" />
              <circle cx="131" cy="112" r="2" fill="white" opacity={0.8} />
              <rect x="121" y="108" width="26" height="0" fill="#fff8ef">
                <animate attributeName="height" values="0;0;14;0;0" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
                <animate attributeName="y" values="108;108;101;108;108" keyTimes="0;0.94;0.97;1;1" dur="5s" repeatCount="indefinite" />
              </rect>
            </g>

            {/* Mouth */}
            <polyline
              ref={pathRef}
              points={smilePoints()}
              fill="none"
              stroke="#ff7aa2"
              strokeWidth={2.6}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Neck (under head, peeks above torso) */}
            <rect x="96" y="196" width="28" height="12" rx="4" fill="#b9824f" />
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}

export default TalkingRobot;
