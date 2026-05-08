import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TalkingRobot } from "./TalkingRobot";
import { useBabble } from "./useBabble";

type Phase = "idle" | "intro" | "deskAppear" | "moving" | "grabPen" | "start" | "done";

const STAGE_W = 680;
const STAGE_H = 420;
const ROBOT_W = 200;
const LEFT_X = 40;
const RIGHT_X = STAGE_W - ROBOT_W - 40;

export function RobotScene() {
  const [phase, setPhase] = useState<Phase>("idle");
  const { analyser, playing, start, stop } = useBabble();

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, p: Phase) => timers.push(setTimeout(() => setPhase(p), ms));
    if (phase === "intro") {
      start();
      after(2600, "deskAppear");
    } else if (phase === "deskAppear") {
      stop();
      after(1100, "moving");
    } else if (phase === "moving") {
      after(1200, "grabPen");
    } else if (phase === "grabPen") {
      after(500, "start");
    } else if (phase === "start") {
      start();
      after(1800, "done");
    } else if (phase === "done" || phase === "idle") {
      stop();
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const onRight = phase === "moving" || phase === "grabPen" || phase === "start" || phase === "done";
  const robotX = onRight ? RIGHT_X : LEFT_X;
  const showDesk =
    phase === "deskAppear" ||
    phase === "moving" ||
    phase === "grabPen" ||
    phase === "start" ||
    phase === "done";
  const penOnDesk = showDesk && phase !== "grabPen" && phase !== "start" && phase !== "done";
  const holdingPen = phase === "grabPen" || phase === "start" || phase === "done";
  const dancing = phase === "start";
  const showStart = phase === "start" || phase === "done";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div
        style={{
          position: "relative",
          width: STAGE_W,
          height: STAGE_H,
          background:
            "radial-gradient(ellipse at 50% 30%, #353142 0%, #1f1d28 60%, #15141c 100%)",
          borderRadius: 22,
          overflow: "hidden",
          boxShadow: "0 24px 70px rgba(0,0,0,0.45), inset 0 0 60px rgba(0,0,0,0.4)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: "auto 0 0 0",
            height: 90,
            background:
              "linear-gradient(180deg, transparent 0%, rgba(255,200,150,0.10) 60%, rgba(255,200,150,0.16) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 28,
            transform: "translateX(-50%)",
            width: 320,
            height: 60,
            background:
              "radial-gradient(ellipse at center, rgba(255,180,120,0.22), transparent 70%)",
            pointerEvents: "none",
          }}
        />

        {/* desk paper + pen */}
        <AnimatePresence>
          {showDesk && (
            <motion.div
              key="desk"
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 220, damping: 22 }}
              style={{
                position: "absolute",
                left: STAGE_W / 2 - 110,
                bottom: 40,
                width: 220,
                filter: "drop-shadow(0 10px 12px rgba(0,0,0,0.4))",
              }}
            >
              <svg viewBox="0 0 220 110" width={220}>
                <rect x="20" y="14" width="180" height="80" rx="4" fill="#fff8ef" stroke="#e8b88a" strokeWidth={1.5} />
                <rect x="20" y="14" width="180" height="14" rx="4" fill="#ffe9d2" />
                <line x1="35" y1="38" x2="185" y2="38" stroke="#d8b89a" />
                <line x1="35" y1="52" x2="185" y2="52" stroke="#d8b89a" />
                <line x1="35" y1="66" x2="185" y2="66" stroke="#d8b89a" />
                <line x1="35" y1="80" x2="155" y2="80" stroke="#d8b89a" />
                <AnimatePresence>
                  {penOnDesk && (
                    <motion.g
                      key="pen"
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7, x: 30, y: -20 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      transform="translate(60 80) rotate(-18)"
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    >
                      <rect x="0" y="0" width="64" height="7" rx="2.5" fill="#ff7aa2" />
                      <rect x="0" y="0" width="10" height="7" fill="#e35d87" />
                      <polygon points="64,0 76,3.5 64,7" fill="#2b2b2b" />
                    </motion.g>
                  )}
                </AnimatePresence>
              </svg>
            </motion.div>
          )}
        </AnimatePresence>

        {/* robot */}
        <motion.div
          animate={{ x: robotX }}
          transition={{ type: "spring", stiffness: 90, damping: 16, mass: 1.1 }}
          style={{
            position: "absolute",
            left: 0,
            bottom: 28,
            width: ROBOT_W,
          }}
        >
          <AnimatePresence>
            {showStart && (
              <motion.div
                key="bubble"
                initial={{ opacity: 0, y: 14, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.85 }}
                transition={{ type: "spring", stiffness: 420, damping: 18 }}
                style={{
                  position: "absolute",
                  top: -22,
                  left: ROBOT_W / 2 - 56,
                  width: 112,
                  padding: "10px 14px",
                  borderRadius: 18,
                  background: "white",
                  color: "#2b2b2b",
                  fontWeight: 800,
                  fontSize: 24,
                  textAlign: "center",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                  pointerEvents: "none",
                }}
              >
                start!
                <div
                  style={{
                    position: "absolute",
                    bottom: -10,
                    left: "50%",
                    marginLeft: -10,
                    width: 0,
                    height: 0,
                    borderLeft: "10px solid transparent",
                    borderRight: "10px solid transparent",
                    borderTop: "10px solid white",
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
          <TalkingRobot
            analyser={analyser}
            playing={playing}
            holdingPen={holdingPen}
            dancing={dancing}
            width={ROBOT_W}
          />
        </motion.div>

        {(phase === "idle" || phase === "done") && (
          <button
            onClick={() => setPhase("intro")}
            style={{
              position: "absolute",
              left: "50%",
              top: 16,
              transform: "translateX(-50%)",
              padding: "10px 18px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.25)",
              background: "rgba(255,255,255,0.1)",
              color: "white",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              backdropFilter: "blur(8px)",
            }}
          >
            {phase === "idle" ? "▶ Play scene" : "↻ Replay"}
          </button>
        )}
      </div>
    </div>
  );
}

export default RobotScene;
