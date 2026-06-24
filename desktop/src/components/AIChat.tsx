import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface AIChatProps {
  onInsertCode: (code: string) => void;
  onAppendCode: (code: string) => void;
  activeFileContent?: string;
  activeFileName?: string;
  selectedText?: string;
}

const AGENT_GUARDRAIL = `You are AegisForge AI, a defensive cybersecurity coding assistant inside an IDE.
Help with secure coding, vulnerability explanation, authorized testing, detection, incident response, and hardening.
When giving potentially dual-use guidance, keep it bounded to lawful lab or owned environments and prefer defensive remediation.`;

const extractFirstCodeBlock = (text: string) => {
  const match = text.match(/```(?:[\w.+-]+)?\s*([\s\S]*?)```/);
  return match?.[1]?.trim() || text;
};

export default function AIChat({
  onInsertCode,
  onAppendCode,
  activeFileContent,
  activeFileName,
  selectedText,
}: AIChatProps) {

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Welcome to AegisForge AI. Ask me to analyze code, generate secure implementations, or explain attack techniques.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [includeContext, setIncludeContext] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (preset?: string) => {

    const promptText = preset || input;

    if (!promptText.trim() || loading) return;

    const selectedPrefix = selectedText?.trim()
      ? `[Selected text from ${activeFileName || "current file"}]\n\`\`\`\n${selectedText.slice(0, 3000)}\n\`\`\`\n\n`
      : "";

    const contextPrefix = includeContext && activeFileContent
      ? `[Context: ${activeFileName || "current file"}]\n\`\`\`\n${activeFileContent.slice(0, 3000)}\n\`\`\`\n\n`
      : "";

    const fullMessage = `${AGENT_GUARDRAIL}\n\n${selectedPrefix}${contextPrefix}${promptText}`;

    const userMessage: Message = {
      role: "user",
      content: `${selectedText?.trim() ? "[+selection] " : ""}${includeContext && activeFileName ? `[+context: ${activeFileName}] ` : ""}${promptText}`,
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!preset) setInput("");
    setLoading(true);

    try {

      const response = await fetch(
        "http://localhost:3001/api/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: fullMessage }),
        }
      );

      const data = await response.json();

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);

    } catch {

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Unable to connect to AI engine. Make sure the server is running on port 3001." },
      ]);

    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Chat cleared. How can I help you?",
      },
    ]);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const quickActions = [
    {
      label: "Explain",
      prompt: "Explain the selected code or current file. Call out the important control flow and any risky assumptions.",
    },
    {
      label: "Fix",
      prompt: "Improve the selected code or current file for correctness, reliability, and security. Return the improved code in one fenced code block, followed by a short explanation.",
    },
    {
      label: "Security",
      prompt: "Review the selected code or current file for security issues. Prioritize exploitable bugs, data exposure, unsafe defaults, and concrete fixes.",
    },
  ];

  return (
    <div className="flex flex-col h-full">

      {/* Header */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">AI Assistant</span>
        <div className="flex items-center gap-2">
          {selectedText?.trim() && (
            <span className="text-[10px] text-emerald-300 bg-emerald-950/50 border border-emerald-800 px-1.5 py-0.5 rounded">
              selection
            </span>
          )}
          {activeFileName && (
            <label className="flex items-center gap-1 text-xs text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="accent-blue-500"
              />
              <span className="truncate max-w-[80px]" title={activeFileName}>+{activeFileName}</span>
            </label>
          )}
          <button
            onClick={clearChat}
            className="text-xs text-slate-500 hover:text-slate-300 px-2 py-0.5 rounded hover:bg-slate-800 transition"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 mb-3 shrink-0">
        {quickActions.map((action) => (
          <button
            key={action.label}
            onClick={() => sendMessage(action.prompt)}
            disabled={loading || (!activeFileContent && !selectedText)}
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-300 transition"
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">

        {messages.map((msg, index) => (

          <div
            key={index}
            className={`p-3 rounded-lg text-sm ${
              msg.role === "assistant"
                ? "bg-slate-800 text-slate-200"
                : "bg-blue-600/80 text-white ml-4"
            }`}
          >
            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

            {msg.role === "assistant" && index > 0 && (
              <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-slate-700">
                <button
                  onClick={() => onInsertCode(extractFirstCodeBlock(msg.content))}
                  className="text-xs bg-green-700 hover:bg-green-600 px-2 py-1 rounded transition"
                >
                  Apply Code
                </button>
                <button
                  onClick={() => onInsertCode(msg.content)}
                  className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded transition"
                >
                  Replace
                </button>
                <button
                  onClick={() => onAppendCode(extractFirstCodeBlock(msg.content))}
                  className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded transition"
                >
                  Append
                </button>
                <button
                  onClick={() => copyToClipboard(msg.content)}
                  className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded transition"
                >
                  Copy
                </button>
              </div>
            )}
          </div>

        ))}

        {loading && (
          <div className="flex items-center gap-2 p-3 bg-slate-800 rounded-lg">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></span>
            </div>
            <span className="text-xs text-slate-400">Thinking...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 mt-3 shrink-0">

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask AegisForge AI... (Enter to send, Shift+Enter for newline)"
          rows={2}
          disabled={loading}
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm outline-none resize-none focus:border-blue-500 transition disabled:opacity-50"
        />

        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 rounded text-sm transition self-stretch"
        >
          {loading ? "..." : "Send"}
        </button>

      </div>

    </div>
  );
}
