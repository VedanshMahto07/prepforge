import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Components/Navbar.jsx";
import Footer from "../Components/Footer.jsx";
import { roles } from "../Data/Roles.js";
import { askMentor } from "../Services/Gemini.js";
import { extractTextFromResumeFile } from "../Services/ResumeParser.js";
import { getUserSettings } from "../Services/UserDataStorage.js";

const resumeQuickPrompts = [
  "Audit my resume for this role and tell me what can be improved.",
  "Rewrite my weakest project bullet points with stronger impact metrics.",
  "What tough interview questions will a hiring manager ask from my resume?",
];

const topicQuickPrompts = [
  "Explain React reconciliation & Fiber in simple terms with an interview-ready answer.",
  "How does database indexing work and when can it hurt write performance?",
  "Give me a strong STAR framework example for handling a production outage.",
];

function formatMentorText(raw) {
  return String(raw || "")
    .replace(/^[-_*]{3,}\s*$/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function Mentor() {
  const navigate = useNavigate();
  const [defaults] = useState(() => getUserSettings());

  const [targetRole, setTargetRole] = useState(
    defaults.targetRole || "Software Engineer"
  );
  const [resumeText, setResumeText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [parsingResume, setParsingResume] = useState(false);
  const [parseError, setParseError] = useState("");

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      sender: "ai",
      text: "Welcome to PrepForge AI Mentor. Upload your resume on the left for a tailored review, or ask me to break down any technical or behavioral interview topic you want to master.",
    },
  ]);

  const chatContainerRef = useRef(null);
  const nextIdRef = useRef(1);

  const scrollChatToBottom = () => {
    const el = chatContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  };

  useEffect(() => {
    if (sending) {
      scrollChatToBottom();
    }
  }, [sending]);

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    setParseError("");
    setParsingResume(true);

    try {
      const extracted = await extractTextFromResumeFile(file);
      if (!extracted) {
        setParseError(
          "Could not extract text from this file. Please paste your resume text below."
        );
      } else {
        setResumeText(extracted);
      }
    } catch {
      setParseError("Failed to read file. Please paste your resume text below.");
    } finally {
      setParsingResume(false);
    }
  };

  const handleSend = async (customText) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || sending) return;

    const nextId = () => {
      nextIdRef.current += 1;
      return nextIdRef.current;
    };

    const userMsg = {
      id: `u-${nextId()}`,
      sender: "user",
      text: textToSend,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    if (!customText) setInput("");
    setSending(true);

    try {
      const reply = await askMentor(
        textToSend,
        targetRole,
        resumeText,
        updatedMessages
      );
      setMessages((prev) => [
        ...prev,
        { id: `a-${nextId()}`, sender: "ai", text: reply },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${nextId()}`,
          sender: "ai",
          text: "Unable to reach the AI mentor right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <Navbar />

      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                AI Mentor &amp; Resume Coach
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Upload your resume for actionable improvements or ask about any concept you want to understand clearly.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate("/setup", {
                  state: { preselectedRole: targetRole },
                })
              }
              className="shrink-0 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
            >
              Practice {targetRole} →
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Sidebar: Resume + Role Context + Quick Prompts */}
            <aside className="space-y-5 lg:col-span-4">
              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Target Role
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.1] bg-black px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/30"
                >
                  <option value="Software Engineer">General / Software Engineer</option>
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                      Resume Context
                    </label>
                    <label className="cursor-pointer rounded-lg border border-white/[0.12] bg-black px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white">
                      {parsingResume
                        ? "Reading PDF..."
                        : resumeFileName
                        ? "Replace File"
                        : "Upload PDF / TXT"}
                      <input
                        type="file"
                        accept=".pdf,.txt,.md"
                        onChange={handleResumeUpload}
                        disabled={parsingResume}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {resumeFileName && (
                    <p className="mb-2 truncate font-mono text-[11px] text-emerald-400">
                      Loaded: {resumeFileName}
                    </p>
                  )}

                  {parseError && (
                    <p className="mb-2 text-xs text-red-400">{parseError}</p>
                  )}

                  <textarea
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Upload a PDF/TXT resume or paste your experience & projects here..."
                    rows={5}
                    className="w-full rounded-xl border border-white/[0.1] bg-black p-3 text-xs leading-relaxed text-white placeholder-zinc-500 outline-none focus:border-white/30"
                  />
                </div>
              </div>

              {/* Quick Prompts */}
              <div className="rounded-2xl border border-white/[0.08] bg-zinc-950 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Resume Review Prompts
                </p>
                <div className="space-y-2">
                  {resumeQuickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      disabled={sending}
                      className="w-full rounded-xl border border-white/[0.07] bg-black px-3.5 py-2.5 text-left text-xs text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <p className="mt-5 mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Understand a Topic
                </p>
                <div className="space-y-2">
                  {topicQuickPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSend(p)}
                      disabled={sending}
                      className="w-full rounded-xl border border-white/[0.07] bg-black px-3.5 py-2.5 text-left text-xs text-zinc-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Right Panel: AI Mentor Chat Workspace */}
            <section className="flex h-[640px] flex-col rounded-2xl border border-white/[0.08] bg-zinc-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] lg:col-span-8">
              <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Mentor Session
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Context: {targetRole}
                    {resumeText.trim() ? " • Resume attached" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setMessages([
                      {
                        id: "reset",
                        sender: "ai",
                        text: "Conversation cleared. Ask me anything about your resume or any interview topic.",
                      },
                    ])
                  }
                  className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-white/25 hover:text-white"
                >
                  Clear Chat
                </button>
              </div>

              {/* Messages */}
              <div
                ref={chatContainerRef}
                className="flex-1 space-y-4 overflow-y-auto p-6"
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.sender === "user"
                          ? "bg-white font-medium text-black"
                          : "border border-white/[0.08] bg-black text-zinc-200"
                      }`}
                    >
                      {msg.sender === "ai" ? formatMentorText(msg.text) : msg.text}
                    </div>
                  </div>
                ))}

                {sending && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-white/[0.08] bg-black px-4 py-3 text-xs text-zinc-400">
                      Thinking...
                    </div>
                  </div>
                )}
              </div>

              {/* Input Bar */}
              <div className="border-t border-white/[0.08] p-4">
                <div className="flex items-end gap-3">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Ask how to improve your resume, or ask to explain any topic simply..."
                    rows={2}
                    className="flex-1 resize-none rounded-xl border border-white/[0.1] bg-black px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-white/30"
                  />
                  <button
                    type="button"
                    onClick={() => handleSend()}
                    disabled={!input.trim() || sending}
                    className="shrink-0 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Send
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
