
import React, { useEffect, useRef, useState } from "react";
import "./index.css";
import TypingIndicator from "./TypingIndicator";
import ReactMarkdown from "react-markdown";

function App() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem("chat_messages");
    return saved ? JSON.parse(saved) : [];
  });
  const [loading, setLoading] = useState(false);

  const socketRef = useRef(null);

  // 🔹 Save messages to localStorage
  useEffect(() => {
    localStorage.setItem("chat_messages", JSON.stringify(messages));
  }, [messages]);

  // 🔹 WebSocket connection
  useEffect(() => {
    socketRef.current = new WebSocket("ws://localhost:2000");

    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);

      // AI message start
      if (data.type === "start") {
        setLoading(true);
        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            content: "",
            timestamp: new Date().toISOString(),
          },
        ]);
      }

      // Streaming chunk
      if (data.type === "chunk") {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].content += data.content;
          return updated;
        });
      }

      // End
      if (data.type === "end") {
        setLoading(false);
      }
    };

    socketRef.current.onerror = () => {
      setLoading(false);
    };

    return () => socketRef.current.close();
  }, []);

  // 🔹 Send message
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userMessage = {
      role: "user",
      content: question,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);

    socketRef.current.send(
      JSON.stringify({
        prompt: question,
      })
    );

    setQuestion("");
  };

  // 🔹 Clear chat
  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem("chat_messages");
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">
          <span className="gemini-gradient">Gemini</span> Chat App
        </h1>
        <div className="status-indicator">
          <span className="status-dot online"></span>
          <span className="status-text">Online</span>
        </div>
      </header>

      <main className="main-content">
        <div className="chat-layout">
          {/* LEFT PANEL */}
          <div className="input-panel">
            <form className="message-form" onSubmit={handleSubmit}>
              <h2>Send Message</h2>

              <textarea
                className="message-textarea"
                placeholder="Type your message..."
                rows="6"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={loading}
              />

              <button type="submit" disabled={loading}>
                Send
              </button>

              <button type="button" onClick={clearChat}>
                Clear Chat
              </button>
            </form>
          </div>

          {/* RIGHT PANEL */}
          <div className="chat-panel">
            <h2>Chat</h2>

            <div className="messages-container">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`message ${
                    msg.role === "user" ? "user-message" : "ai-message"
                  }`}
                >
                  <div className="message-content">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  <div className="timestamp">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}

              {loading && <TypingIndicator />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
