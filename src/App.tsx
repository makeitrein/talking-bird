import { useState } from "react";
import { TalkingBird } from "./TalkingBird";
import { TalkingRobot } from "./TalkingRobot";
import { useAudio } from "./useAudio";
import dictation from "./dictation.mp3" with { type: "file" };
import "./index.css";

const DEFAULT_AUDIO = dictation;

export function App() {
  const [src, setSrc] = useState<string>(DEFAULT_AUDIO);
  const { analyser, playing, audioProps } = useAudio();

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSrc(URL.createObjectURL(file));
  }

  return (
    <div className="app" style={{ textAlign: "center", padding: 24 }}>
      <h1>Talking Bird</h1>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <TalkingBird analyser={analyser} playing={playing} />
        <TalkingRobot analyser={analyser} playing={playing} />
        <audio {...audioProps} src={src} controls />
      </div>
      <div style={{ marginTop: 24, display: "grid", gap: 8, justifyItems: "center" }}>
        <label style={{ fontSize: 14, opacity: 0.75 }}>
          Or load your own file:&nbsp;
          <input type="file" accept="audio/*" onChange={onFile} />
        </label>
        <code style={{ fontSize: 12, opacity: 0.5, maxWidth: 480, wordBreak: "break-all" }}>
          {src}
        </code>
      </div>
    </div>
  );
}

export default App;
