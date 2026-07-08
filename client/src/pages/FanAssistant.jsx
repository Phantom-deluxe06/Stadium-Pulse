import { useEffect, useRef, useState } from "react";
import { sendChatMessage } from "../lib/api";

const SUGGESTIONS = [
  "¿Dónde puedo comer algo rápido cerca de una entrada con poca espera?",
  "Which gate has the shortest wait right now?",
  "Is there a restroom near Gate 4?",
  "Any safety incidents I should know about?",
];

const WELCOME = {
  role: "assistant",
  text: "Hi, I'm Pulse. Ask me about gate lines, food, restrooms, or safety — in any language, I'll answer in kind.",
  detectedLanguage: "English",
};

export default function FanAssistant() {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function handleSend(text) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendChatMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: res.fallback ? "error" : "assistant",
          text: res.reply,
          detectedLanguage: res.detectedLanguage,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "error", text: `Something went wrong: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat-page">
      <div className="chat-header">
        <h1>Fan Assistant</h1>
        <p>Real answers on gates, food, and safety — pulled straight from live stadium data.</p>
      </div>

      <div className="chat-scroll" ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={`chat-msg chat-msg--${m.role}`}>
            {m.role === "assistant" && m.detectedLanguage && m.detectedLanguage !== "English" && (
              <span className="chat-lang-tag">Translated from {m.detectedLanguage}</span>
            )}
            <div>{m.text}</div>
          </div>
        ))}
        {loading && (
          <div className="chat-typing">
            <span></span>
            <span></span>
            <span></span>
          </div>
        )}
      </div>

      {messages.length <= 1 && (
        <div className="chat-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="chat-suggestion" onClick={() => handleSend(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat-input-bar"
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about gates, food, restrooms, safety..."
          disabled={loading}
        />
        <button type="submit" className="btn btn--primary" disabled={loading || !input.trim()}>
          {loading ? <span className="spinner" /> : "➤"}
        </button>
      </form>
    </div>
  );
}
