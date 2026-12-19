import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useSearchParams } from "react-router-dom";
import {
  Bot,
  Send,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  FileText,
  Mic,
  MicOff,
  Volume2,
  Square,
  Languages,
} from "lucide-react";

import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  getLanguage,
} from "../services/languages";
import { useSpeech } from "../components/voice/useSpeech";
import { useLanguage } from "../context/LanguageContext";

export default function AIAssistant() {
  const { language: globalLanguage, setLanguage: setGlobalLanguage, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [cases, setCases] = useState([]);
  const [caseId, setCaseId] = useState("");

  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      content: t("ai.welcome"),
      language: globalLanguage,
    },
  ]);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [language, setLanguage] = useState(globalLanguage);

  // Synchronize local language when global language selector in Topbar changes
  useEffect(() => {
    if (globalLanguage && globalLanguage !== language) {
      setLanguage(globalLanguage);
      // Update welcome message if it is the only message
      setMessages((prev) => {
        if (prev.length === 1 && prev[0].id === "welcome") {
          return [
            {
              id: "welcome",
              role: "assistant",
              content: t("ai.welcome"),
              language: globalLanguage,
            },
          ];
        }
        return prev;
      });
    }
  }, [globalLanguage, t]);

  const [casesLoading, setCasesLoading] = useState(true);
  const [casesError, setCasesError] = useState("");
  const [chatError, setChatError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  /*
   * -----------------------------------------
   * SPEECH INTEGRATION
   * -----------------------------------------
   */
  const handleFinalTranscript = (combinedText) => {
    setInput(combinedText);
  };

  const {
    isRecognitionSupported,
    isListening,
    interimText,
    recognitionError,
    startListening,
    stopListening,
    clearRecognitionError,

    isSynthesisSupported,
    isSpeaking,
    speakingId,
    speechError,
    speakText,
    stopSpeaking,
    clearSpeechError,
  } = useSpeech({
    language,
    onFinalTranscript: handleFinalTranscript,
  });

  const activeLangConfig = getLanguage(language);

  /*
   * -----------------------------------------
   * LOAD USER CASES
   * -----------------------------------------
   */
  async function loadCases() {
    try {
      setCasesLoading(true);
      setCasesError("");

      const response = await api.get("/cases");
      const data = Array.isArray(response.data) ? response.data : [];
      setCases(data);
    } catch (error) {
      console.error("AI Assistant - cases loading error:", error);
      setCases([]);
      setCasesError(
        error.response?.data?.message || "Unable to load your cases."
      );
    } finally {
      setCasesLoading(false);
    }
  }

  useEffect(() => {
    loadCases();
  }, []);

  /*
   * -----------------------------------------
   * AUTO SCROLL
   * -----------------------------------------
   */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, busy, interimText]);

  /*
   * -----------------------------------------
   * SELECTED CASE
   * -----------------------------------------
   */
  const selectedCase = useMemo(() => {
    return cases.find((item) => item._id === caseId);
  }, [cases, caseId]);

  /*
   * -----------------------------------------
   * TOGGLE MIC DICTATION
   * -----------------------------------------
   */
  function toggleMic() {
    if (busy) return;
    clearRecognitionError();

    if (isListening) {
      stopListening();
    } else {
      startListening(input);
    }
  }

  /*
   * -----------------------------------------
   * TOGGLE SPEECH SYNTHESIS PLAYBACK
   * -----------------------------------------
   */
  function toggleSpeakMessage(message) {
    clearSpeechError();
    if (isSpeaking && speakingId === message.id) {
      stopSpeaking();
    } else {
      speakText({
        text: message.content,
        language: message.language || language,
        messageId: message.id,
      });
    }
  }

  /*
   * -----------------------------------------
   * SEND MESSAGE
   * -----------------------------------------
   */
  async function send(customText = null) {
    if (isListening) {
      stopListening();
    }

    const text = typeof customText === "string" ? customText : input;
    const trimmed = text.trim();

    if (!trimmed || busy) {
      return;
    }

    setChatError("");
    clearSpeechError();

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      language,
    };

    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setBusy(true);

    try {
      const history = nextMessages.slice(-10).map((message) => ({
        role: message.role,
        content: message.content,
      }));

      const response = await api.post("/ai/chat", {
        message: trimmed,
        language,
        caseId: caseId || null,
        caseContext: caseId && selectedCase
          ? {
              title: selectedCase.title,
              description: selectedCase.description,
              caseType: selectedCase.caseType,
              status: selectedCase.status,
              court: selectedCase.court,
              location: selectedCase.location,
              nextHearing: selectedCase.nextHearing,
            }
          : null,
        history,
      }, { timeout: 120000 });

      const answer =
        response.data?.answer ||
        response.data?.message ||
        "I couldn't generate a response.";

      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: answer,
        language,
      };

      setMessages((previous) => [...previous, assistantMessage]);
    } catch (error) {
      console.error("AI Assistant chat error:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.detail ||
        "The AI service is currently unavailable. Please make sure the FastAPI AI service is running.";

      setChatError(errorMessage);

      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: `I couldn't process that request.\n\n${errorMessage}`,
          isError: true,
          language,
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }

  // Handle voice query passed via URL (e.g. from GlobalVoiceBar)
  const initialQueryHandledRef = useRef(false);
  useEffect(() => {
    const q = searchParams.get("q");
    if (q && !initialQueryHandledRef.current) {
      initialQueryHandledRef.current = true;
      setInput(q);
      send(q);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  /*
   * -----------------------------------------
   * ENTER KEY
   * -----------------------------------------
   */
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  /*
   * -----------------------------------------
   * CLEAR CHAT
   * -----------------------------------------
   */
  function clearChat() {
    if (busy) return;
    stopListening();
    stopSpeaking();

    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: "Chat cleared. How can I help you with your legal question?",
        language,
      },
    ]);

    setChatError("");
    setInput("");
  }

  /*
   * -----------------------------------------
   * COPY RESPONSE
   * -----------------------------------------
   */
  async function copyMessage(message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      setTimeout(() => {
        setCopiedId(null);
      }, 1500);
    } catch (error) {
      console.error("Unable to copy AI response:", error);
    }
  }

  /*
   * -----------------------------------------
   * QUICK PROMPTS
   * -----------------------------------------
   */
  const prompts = [
    t("ai.prompt1"),
    t("ai.prompt2"),
    t("ai.prompt3"),
    t("ai.prompt4"),
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("ai.eyebrow")}
        title={t("ai.title")}
        description={t("ai.description")}
        action={
          <button className="btn ghost" onClick={clearChat} disabled={busy}>
            <Trash2 size={16} />
            {t("ai.clearChat")}
          </button>
        }
      />

      {chatError && (
        <div className="page-error" style={{ marginBottom: "16px" }}>
          <AlertCircle size={17} />
          <span>{chatError}</span>
        </div>
      )}

      {recognitionError && (
        <div className="notice warning" style={{ marginBottom: "16px" }}>
          <AlertCircle size={16} />
          <span>{recognitionError}</span>
          <button
            className="btn ghost"
            style={{ padding: "2px 8px", fontSize: "11px", marginLeft: "auto" }}
            onClick={clearRecognitionError}
          >
            {t("common.dismiss")}
          </button>
        </div>
      )}

      {speechError && (
        <div className="notice warning" style={{ marginBottom: "16px" }}>
          <AlertCircle size={16} />
          <span>{speechError}</span>
          <button
            className="btn ghost"
            style={{ padding: "2px 8px", fontSize: "11px", marginLeft: "auto" }}
            onClick={clearSpeechError}
          >
            {t("common.dismiss")}
          </button>
        </div>
      )}

      <div className="ai-layout">
        <section className="panel chat-panel">
          <div className="chat-head ai-chat-head">
            <div className="ai-avatar">
              <Bot size={20} />
            </div>

            <div>
              <h3>{t("brand.name")} {t("nav.aiAssistant")}</h3>
              <small>
                {selectedCase
                  ? `Context: ${selectedCase.title || "Selected case"}`
                  : t("ai.description")}
              </small>
            </div>
          </div>

          {/* Messages */}
          <div className="messages ai-messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message ai-message ${message.role} ${
                  message.isError ? "message-error" : ""
                }`}
              >
                <div className={`message-content ai-message-content ${message.role === "assistant" ? "markdown-content" : ""}`}>
                  {message.role === "assistant" ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a: ({ node, ...props }) => (
                          <a {...props} target="_blank" rel="noopener noreferrer" />
                        ),
                      }}
                    >
                      {String(message.content || "").replace(/\\n?svgsvg\\s*$/i, "")}
                    </ReactMarkdown>
                  ) : (
                    message.content
                  )}
                </div>

                {message.role === "assistant" &&
                  message.id !== "welcome" &&
                  !message.isError && (
                    <div className="message-actions ai-message-actions">
                      {/* TTS Speak button */}
                      {isSynthesisSupported && (
                        <button
                          className="copy-message"
                          style={{ position: "static" }}
                          title={
                            isSpeaking && speakingId === message.id
                              ? t("ai.stopListen")
                              : `${t("ai.listen")} (${getLanguage(message.language).label})`
                          }
                          aria-label={
                            isSpeaking && speakingId === message.id
                              ? t("ai.stopListen")
                              : `${t("ai.listen")} (${getLanguage(message.language).label})`
                          }
                          onClick={() => toggleSpeakMessage(message)}
                        >
                          {isSpeaking && speakingId === message.id ? (
                            <Square size={14} style={{ color: "#e53e3e" }} />
                          ) : (
                            <Volume2 size={14} />
                          )}
                        </button>
                      )}

                      {/* Copy message button */}
                      <button
                        className="copy-message"
                        style={{ position: "static" }}
                        title={t("ai.copy")}
                        aria-label={t("ai.copy")}
                        onClick={() => copyMessage(message)}
                      >
                        {copiedId === message.id ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    </div>
                  )}
              </div>
            ))}

            {busy && (
              <div className="message assistant">
                <div className="typing">
                  <span />
                  <span />
                  <span />
                  <small>{t("ai.thinking")}</small>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Interim speech recognition preview */}
          {isListening && interimText && (
            <div
              style={{
                padding: "6px 15px",
                background: "#f8fafc",
                borderTop: "1px dashed #cbd5e1",
                fontSize: "12px",
                color: "#475569",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
              aria-live="polite"
            >
              <span className="voice-pulse-dot" style={{ display: "inline-block" }} />
              <span>
                <strong>{activeLangConfig.nativeName || activeLangConfig.label}:</strong> {interimText}
              </span>
            </div>
          )}

          {/* Composer */}
          <div className="chat-compose ai-chat-compose">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`${t("ai.placeholder")} ${activeLangConfig.nativeName || activeLangConfig.label}...`}
              rows={2}
              disabled={busy}
              className="ai-chat-input"
              aria-label="Legal question input"
            />

            {/* Language Selector in composer */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                alignItems: "center",
              }}
            >
              <select
                value={language}
                onChange={(e) => {
                  if (isListening) stopListening();
                  setLanguage(e.target.value);
                  setGlobalLanguage(e.target.value);
                }}
                disabled={busy || isListening}
                style={{
                  fontSize: "11.5px",
                  fontWeight: 600,
                  padding: "6px 8px",
                  borderRadius: "8px",
                  border: "1px solid var(--line)",
                  background: "#fff",
                  color: "var(--brand)",
                  cursor: "pointer",
                  width: "110px",
                }}
                aria-label={t("topbar.selectLanguage")}
                title={t("topbar.selectLanguage")}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", gap: "6px" }}>
                {/* Microphone dictation button */}
                {isRecognitionSupported && (
                  <button
                    type="button"
                    className={`btn ${isListening ? "primary" : "ghost"}`}
                    style={{
                      width: "42px",
                      height: "42px",
                      padding: 0,
                      borderRadius: "9px",
                      background: isListening ? "#e53e3e" : undefined,
                      borderColor: isListening ? "#e53e3e" : undefined,
                      color: isListening ? "#fff" : undefined,
                    }}
                    onClick={toggleMic}
                    disabled={busy}
                    aria-pressed={isListening}
                    aria-label={
                      isListening
                        ? t("ai.stopListen")
                        : `${t("ai.recording")} ${activeLangConfig.label}`
                    }
                    title={
                      isListening
                        ? t("ai.stopListen")
                        : `${t("ai.recording")} ${activeLangConfig.label}`
                    }
                  >
                    {isListening ? (
                      <MicOff size={18} />
                    ) : (
                      <Mic size={18} />
                    )}
                  </button>
                )}

                {/* Send button */}
                <button
                  type="button"
                  className="send-btn"
                  onClick={() => send()}
                  disabled={busy || !input.trim()}
                  title={t("messages.send")}
                  aria-label={t("messages.send")}
                >
                  {busy ? (
                    <RefreshCw size={18} className="spin" />
                  ) : (
                    <Send size={18} />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="chat-hint ai-chat-hint">
            <span>
              {t("ai.hint")}
            </span>
            {isListening && (
              <span style={{ color: "#e53e3e", fontWeight: 600 }}>
                ● {t("ai.recording")} {activeLangConfig.label}...
              </span>
            )}
          </div>
        </section>

        {/* Context Sidebar */}
        <aside className="panel context-panel ai-context-panel">
          <div className="panel-title">
            <div>
              <h3>
                <Sparkles size={17} />
                {t("ai.addContext")}
              </h3>
              <small>{t("ai.contextSub")}</small>
            </div>
          </div>

          {/* Case selection */}
          <label>
            {t("ai.useCase")}
            <select
              value={caseId}
              onChange={(event) => setCaseId(event.target.value)}
              disabled={casesLoading}
            >
              <option value="">{t("ai.noCaseSelected")}</option>
              {cases.map((item) => (
                <option key={item._id} value={item._id}>
                  
                  {item.title || "Untitled case"}
                </option>
              ))}
            </select>
          </label>

          {casesLoading && (
            <div className="context-loading">
              <RefreshCw size={14} className="spin" />
              {t("ai.loadingCases")}
            </div>
          )}

          {casesError && (
            <div className="context-error">
              <AlertCircle size={15} />
              <span>{casesError}</span>
              <button className="btn ghost" onClick={loadCases}>
                {t("common.retry")}
              </button>
            </div>
          )}

          {/* Selected case information */}
          {selectedCase && (
            <div className="case-context-card">
              <div>
                <small>CASE TITLE</small>
                <b>{selectedCase.title || t("common.none")}</b>
              </div>
              <div>
                <small>{t("ai.caseStatus")}</small>
                <span className="badge">
                  {String(selectedCase.status || "UNKNOWN").replaceAll("_", " ")}
                </span>
              </div>
              {selectedCase.caseType && (
                <div>
                  <small>{t("ai.caseType")}</small>
                  <span>{selectedCase.caseType}</span>
                </div>
              )}
            </div>
          )}

          {/* Quick prompts */}
          <div className="prompt-list">
            <b>{t("ai.tryAsking")}</b>
            {prompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => send(prompt)}
                disabled={busy}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Disclaimer */}
          <div className="ai-disclaimer">
            <AlertCircle size={15} />
            <p>
              {t("ai.disclaimer")}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}