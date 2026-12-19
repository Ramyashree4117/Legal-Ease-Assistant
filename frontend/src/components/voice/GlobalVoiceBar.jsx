import { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Volume2, VolumeX, Mic, MicOff, Square, Sparkles } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { useSpeech } from "./useSpeech";
import { cleanTextForSpeech, getLanguage } from "../../services/languages";

export default function GlobalVoiceBar() {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeVoicePrompt, setActiveVoicePrompt] = useState("");
  const [voiceNotice, setVoiceNotice] = useState("");
  const noticeTimerRef = useRef(null);

  const langConfig = getLanguage(language);

  const showVoiceNotice = useCallback((msg, duration = 4000) => {
    setVoiceNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      setVoiceNotice("");
    }, duration);
  }, []);

  /*
   * -------------------------------------------------------------
   * VOICE COMMAND / NAVIGATION HANDLER
   * -------------------------------------------------------------
   */
  const handleFinalVoiceCommand = useCallback(
    (transcript) => {
      if (!transcript || !transcript.trim()) return;
      const lower = transcript.toLowerCase().trim();
      setActiveVoicePrompt(transcript);

      // 1. Dashboard navigation
      if (
        lower.includes("dashboard") ||
        lower.includes("ಡ್ಯಾಶ್‌ಬೋರ್ಡ್") ||
        lower.includes("ಡ್ಯಾಶ್") ||
        lower.includes("डैशबोर्ड")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.dashboard") })}`);
        navigate("/app/dashboard");
        speakText({
          text: t("voice.navigating", { destination: t("nav.dashboard") }),
          language,
        });
      }
      // 2. Document Generator navigation
      else if (
        lower.includes("generator") ||
        lower.includes("draft") ||
        lower.includes("ದಾಖಲೆ ರಚನೆ") ||
        lower.includes("ಕರಡು") ||
        lower.includes("दस्तावेज़ जनरेटर") ||
        lower.includes("जनरेटर")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.docGenerator") })}`);
        navigate(user?.role === "CITIZEN" ? "/app/generator" : "/app/cases");
        speakText({
          text: t("voice.navigating", { destination: t("nav.docGenerator") }),
          language,
        });
      }
      // 3. AI Assistant navigation
      else if (
        lower.includes("assistant") ||
        lower.includes("ai") ||
        lower.includes("ಎಐ") ||
        lower.includes("ಸಹಾಯಕ") ||
        lower.includes("सहायक")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.aiAssistant") })}`);
        navigate(user?.role === "CITIZEN" ? "/app/ai" : "/app/cases");
        speakText({
          text: t("voice.navigating", { destination: t("nav.aiAssistant") }),
          language,
        });
      }
      // 4. Cases navigation
      else if (
        lower.includes("case") ||
        lower.includes("ಪ್ರಕರಣ") ||
        lower.includes("ಕೇಸ್") ||
        lower.includes("मामला") ||
        lower.includes("मामले")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.myCases") })}`);
        navigate("/app/cases");
        speakText({
          text: t("voice.navigating", { destination: t("nav.myCases") }),
          language,
        });
      }
      // 5. Documents library
      else if (
        lower.includes("document") ||
        lower.includes("ದಾಖಲೆ") ||
        lower.includes("ದಸ್ತಾವೇಜು") ||
        lower.includes("दस्तावेज़")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.documents") })}`);
        navigate("/app/documents");
        speakText({
          text: t("voice.navigating", { destination: t("nav.documents") }),
          language,
        });
      }
      // 6. Find a Lawyer
      else if (
        lower.includes("lawyer") ||
        lower.includes("advocate") ||
        lower.includes("ವಕೀಲ") ||
        lower.includes("ವಕೀಲರು") ||
        lower.includes("वकील")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.findLawyer") })}`);
        navigate(user?.role === "CITIZEN" ? "/app/lawyers" : "/app/cases");
        speakText({
          text: t("voice.navigating", { destination: t("nav.findLawyer") }),
          language,
        });
      }
      // 7. Hearings
      else if (
        lower.includes("hearing") ||
        lower.includes("court") ||
        lower.includes("ವಿಚಾರಣೆ") ||
        lower.includes("ಕೋರ್ಟ್") ||
        lower.includes("सुनवाई")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.hearings") })}`);
        navigate("/app/hearings");
        speakText({
          text: t("voice.navigating", { destination: t("nav.hearings") }),
          language,
        });
      }
      // 8. Messages
      else if (
        lower.includes("message") ||
        lower.includes("chat") ||
        lower.includes("ಸಂದೇಶ") ||
        lower.includes("ಚಾಟ್") ||
        lower.includes("संदेश")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.messages") })}`);
        navigate("/app/messages");
        speakText({
          text: t("voice.navigating", { destination: t("nav.messages") }),
          language,
        });
      }
      // 9. Profile
      else if (
        lower.includes("profile") ||
        lower.includes("account") ||
        lower.includes("ಪ್ರೊಫೈಲ್") ||
        lower.includes("ಖಾತೆ") ||
        lower.includes("प्रोफ़ाइल") ||
        lower.includes("खाता")
      ) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.profile") })}`);
        navigate("/app/profile");
        speakText({
          text: t("voice.navigating", { destination: t("nav.profile") }),
          language,
        });
      }
      // Additional destinations available to every signed-in role.
      else if (lower.includes("resource") || lower.includes("ಕಾನೂನು ಸಂಪನ್ಮೂಲ") || lower.includes("ಸಂಪನ್ಮೂಲ") || lower.includes("संसाधन") || lower.includes("कानूनी सहायता")) {
        showVoiceNotice(t("voice.navigating", { destination: t("nav.resources") }));
        navigate(user?.role === "CITIZEN" ? "/app/resources" : "/app/cases");
        speakText({ text: t("voice.navigating", { destination: t("nav.resources") }), language });
      }
      else if (lower.includes("notification") || lower.includes("ಅಧಿಸೂಚನೆ") || lower.includes("सूचना")) {
        showVoiceNotice(t("voice.navigating", { destination: t("nav.notifications") }));
        navigate("/app/notifications");
        speakText({ text: t("voice.navigating", { destination: t("nav.notifications") }), language });
      }
      else if (lower.includes("request") || lower.includes("ವಿನಂತಿ") || lower.includes("अनुरोध")) {
        showVoiceNotice(t("voice.navigating", { destination: t("nav.caseRequests") }));
        navigate(user?.role === "LAWYER" ? "/app/requests" : "/app/cases");
        speakText({ text: t("voice.navigating", { destination: t("nav.caseRequests") }), language });
      }
      else if (lower.includes("client") || lower.includes("ಗ್ರಾಹಕ") || lower.includes("मुवक्किल")) {
        showVoiceNotice(t("voice.navigating", { destination: t("nav.clients") }));
        navigate(user?.role === "LAWYER" ? "/app/clients" : "/app/cases");
        speakText({ text: t("voice.navigating", { destination: t("nav.clients") }), language });
      }
      else if (lower.includes("admin") || lower.includes("ನಿರ್ವಾಹಕ") || lower.includes("प्रशासन")) {
        showVoiceNotice(t("voice.navigating", { destination: t("nav.admin") }));
        navigate(user?.role === "ADMIN" ? "/app/admin" : "/app/dashboard");
        speakText({ text: t("voice.navigating", { destination: t("nav.admin") }), language });
      }
      else if (lower.includes("security") || lower.includes("ಭದ್ರತೆ") || lower.includes("सुरक्षा")) {
        showVoiceNotice(t("voice.navigating", { destination: t("nav.adminSecurity") }));
        navigate(user?.role === "ADMIN" ? "/app/admin/security" : "/app/dashboard");
        speakText({ text: t("voice.navigating", { destination: t("nav.adminSecurity") }), language });
      }
      else if (lower.includes("logout") || lower.includes("log out") || lower.includes("ಲಾಗ್ ಔಟ್") || lower.includes("लॉगआउट")) {
        showVoiceNotice(t("nav.logout"));
        // Voice navigation does not trigger destructive/session-ending actions.
      }
      // 10. General spoken question -> route to AI Assistant with query
      else if (transcript.length > 3) {
        showVoiceNotice(`${t("voice.navigating", { destination: t("nav.aiAssistant") })}`);
        if (user?.role === "CITIZEN") navigate(`/app/ai?q=${encodeURIComponent(transcript)}`);
        else navigate(user?.role === "ADMIN" ? "/app/admin" : "/app/cases");
      }
    },
    [navigate, language, t, showVoiceNotice, user?.role]
  );

  const {
    isRecognitionSupported,
    isListening,
    interimText,
    startListening,
    stopListening,
    isSynthesisSupported,
    isSpeaking,
    speakText,
    stopSpeaking,
    speechError,
    recognitionError,
  } = useSpeech({
    language,
    onFinalTranscript: (combined) => {
      stopListening();
      handleFinalVoiceCommand(combined);
    },
  });

  // Stop any active speech if user navigates away manually
  useEffect(() => {
    stopSpeaking();
    stopListening();
  }, [location.pathname, stopSpeaking, stopListening]);

  /*
   * -------------------------------------------------------------
   * EXTRACT & READ CURRENT PAGE ALOUD (TEXT-TO-SPEECH)
   * -------------------------------------------------------------
   */
  const handleToggleReadPage = useCallback(() => {
    if (isSpeaking) {
      stopSpeaking();
      showVoiceNotice(t("voice.stopReading"), 2000);
      return;
    }

    // Stop recognition if running
    if (isListening) stopListening();

    // Collect visible page text in a sensible, structured order
    let extractedText = "";

    // 1. Page Header
    const headerElem = document.querySelector(".page-header");
    if (headerElem) {
      const eyebrow = headerElem.querySelector(".eyebrow")?.innerText || "";
      const h1 = headerElem.querySelector("h1")?.innerText || "";
      const desc = headerElem.querySelector("p")?.innerText || "";
      extractedText += `${eyebrow}. ${h1}. ${desc}. `;
    }

    // 2. Stats Cards
    const stats = document.querySelectorAll(".stat-card");
    if (stats.length > 0) {
      stats.forEach((s) => {
        extractedText += `${s.innerText.replace(/\n+/g, " ")}. `;
      });
    }

    // 3. Highlight Panel & Main Panels
    const panels = document.querySelectorAll(".page .panel");
    panels.forEach((p) => {
      // Don't read huge code blocks or inputs
      if (p.offsetParent !== null && !p.classList.contains("chat-panel")) {
        const title = p.querySelector("h2, h3")?.innerText || "";
        const desc = p.querySelector("p")?.innerText || "";
        if (title || desc) {
          extractedText += `${title}. ${desc}. `;
        }
      }
    });

    // Fallback if nothing specific matched
    if (!extractedText.trim()) {
      const pageMain = document.querySelector(".page") || document.querySelector("main");
      extractedText = pageMain?.innerText || "";
    }

    const cleaned = cleanTextForSpeech(extractedText);

    if (!cleaned) {
      showVoiceNotice(t("voice.noTextFound"), 3000);
      return;
    }

    showVoiceNotice(
      t("voice.reading", { lang: langConfig.nativeName || langConfig.label }),
      5000
    );

    speakText({
      text: cleaned,
      language,
      messageId: "page_reader",
    });
  }, [
    isSpeaking,
    isListening,
    stopSpeaking,
    stopListening,
    speakText,
    language,
    langConfig,
    t,
    showVoiceNotice,
  ]);

  /*
   * -------------------------------------------------------------
   * TOGGLE VOICE COMMAND LISTENER
   * -------------------------------------------------------------
   */
  const handleToggleVoiceNav = useCallback(() => {
    if (isListening) {
      stopListening();
      return;
    }

    // If reading page aloud, stop speech before listening
    if (isSpeaking) {
      stopSpeaking();
    }

    showVoiceNotice(
      `${t("voice.listening")} (${langConfig.nativeName || langConfig.label})`,
      5000
    );

    startListening();
  }, [
    isListening,
    isSpeaking,
    stopListening,
    stopSpeaking,
    startListening,
    langConfig,
    t,
    showVoiceNotice,
  ]);

  return (
    <>
      <div className="global-voice-bar">
        {/* Read Page Aloud (TTS) Button */}
        {isSynthesisSupported && (
          <button
            type="button"
            className={`voice-btn ${isSpeaking ? "voice-btn-active speaking" : ""}`}
            onClick={handleToggleReadPage}
            title={
              isSpeaking
                ? t("voice.stopReading")
                : `${t("voice.listenPage")} (${langConfig.label})`
            }
            aria-label={
              isSpeaking
                ? t("voice.stopReading")
                : `${t("voice.listenPage")} (${langConfig.label})`
            }
          >
            {isSpeaking ? (
              <>
                <Square size={16} className="voice-pulse-icon" />
                <span className="voice-btn-label">{t("voice.stopReading")}</span>
              </>
            ) : (
              <>
                <Volume2 size={17} />
                <span className="voice-btn-label">{t("voice.listenPage")}</span>
              </>
            )}
          </button>
        )}

        {/* Global Voice Assistant & Navigation Microphone Button */}
        {isRecognitionSupported && (
          <button
            type="button"
            className={`voice-btn ${isListening ? "voice-btn-active listening" : ""}`}
            onClick={handleToggleVoiceNav}
            title={
              isListening
                ? t("voice.stopListening")
                : `${t("voice.voiceNav")} (${langConfig.label})`
            }
            aria-label={
              isListening
                ? t("voice.stopListening")
                : `${t("voice.voiceNav")} (${langConfig.label})`
            }
            aria-pressed={isListening}
          >
            {isListening ? (
              <>
                <MicOff size={16} className="voice-mic-listening" />
                <span className="voice-btn-label">{t("voice.listeningShort")}</span>
              </>
            ) : (
              <>
                <Mic size={17} />
                <span className="voice-btn-label">{t("voice.voiceNav")}</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Real-time Voice Transcription Banner / Toast */}
      {(isListening || voiceNotice || interimText) && (
        <div className="global-voice-toast" role="status" aria-live="polite">
          <div className="voice-toast-header">
            <span className="voice-pulse-dot" />
            <Sparkles size={15} />
            <b>
              {isListening
                ? `${t("voice.voiceNav")} · ${langConfig.nativeName || langConfig.label}`
                : voiceNotice || t("voice.brand")}
            </b>
          </div>

          {isListening && (
            <p className="voice-toast-body">
              {interimText ? (
                <span className="voice-interim-text">"{interimText}"</span>
              ) : (
                <span className="voice-hint-text">{t("voice.commandsHint")}</span>
              )}
            </p>
          )}

          {!isListening && activeVoicePrompt && (
            <p className="voice-toast-body">
              <span>{t("voice.heard")}: <b>"{activeVoicePrompt}"</b></span>
            </p>
          )}
        </div>
      )}

      {/* Speech or Recognition Errors */}
      {(speechError || recognitionError) && (
        <div className="global-voice-error" role="alert">
          <span>{speechError || recognitionError}</span>
        </div>
      )}
    </>
  );
}
