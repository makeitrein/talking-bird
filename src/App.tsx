import { useState } from "react";
import { TalkingBird } from "./TalkingBird";
import dictation from "./dictation.mp3" with { type: "file" };
import "./index.css";

const DEFAULT_AUDIO = dictation;

export function App() {
  const [src, setSrc] = useState<string>(DEFAULT_AUDIO);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSrc(URL.createObjectURL(file));
  }

  return (
    <div className="app" style={{ textAlign: "center", padding: 24 }}>
      <h1>Talking Bird</h1>
      <TalkingBird src={src} />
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
