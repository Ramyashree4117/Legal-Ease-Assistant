import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import {
  findMatchingVoice,
  cleanTextForSpeech,
  getLanguage,
  DEFAULT_LANGUAGE,
} from "../../services/languages";

/**
 * Custom hook encapsulating browser Speech Recognition and Speech Synthesis.
 */
export function useSpeech({
  language = DEFAULT_LANGUAGE,
  onFinalTranscript,
  onInterimTranscript,
} = {}) {
  const { t } = useLanguage();
  // Speech Recognition state
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [recognitionError, setRecognitionError] = useState("");

  // Speech Synthesis state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [speechError, setSpeechError] = useState("");
  const [voices, setVoices] = useState([]);

  // Check browser capability
  const isRecognitionSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const isSynthesisSupported =
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined";

  // References to preserve state across recognition callbacks
  const recognitionRef = useRef(null);
  const activeSessionRef = useRef({
    baseText: "",
    finalizedSegments: [],
    sessionActive: false,
  });

  const languageRef = useRef(language);
  languageRef.current = language;

  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const onInterimRef = useRef(onInterimTranscript);
  onInterimRef.current = onInterimTranscript;

  // Speech synthesis chunking tracking
  const utteranceQueueRef = useRef([]);
  const isCancelledRef = useRef(false);

  /*
   * -------------------------------------------------------------
   * INITIALIZE VOICES FOR SPEECH SYNTHESIS
   * -------------------------------------------------------------
   */
  useEffect(() => {
    if (!isSynthesisSupported) return;

    function updateVoices() {
      try {
        const available = window.speechSynthesis.getVoices() || [];
        setVoices(available);
      } catch (err) {
        console.warn("Unable to load speech synthesis voices:", err);
      }
    }

    updateVoices();

    if (typeof window.speechSynthesis.onvoiceschanged !== "undefined") {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }

    return () => {
      if (typeof window.speechSynthesis.onvoiceschanged !== "undefined") {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [isSynthesisSupported]);

  /*
   * -------------------------------------------------------------
   * STOP SPEECH RECOGNITION
   * -------------------------------------------------------------
   */
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      recognitionRef.current = null;
    }
    activeSessionRef.current.sessionActive = false;
    setIsListening(false);
    setInterimText("");
    if (onInterimRef.current) onInterimRef.current("");
  }, []);

  /*
   * -------------------------------------------------------------
   * START SPEECH RECOGNITION
   * -------------------------------------------------------------
   */
  const startListening = useCallback(
    (currentFieldValue = "") => {
      if (!isRecognitionSupported) {
        setRecognitionError(
          t("voice.errorUnsupportedRecognition")
        );
        return;
      }

      // Stop any existing session first
      stopListening();

      // Reset errors
      setRecognitionError("");
      setInterimText("");

      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      const langConfig = getLanguage(languageRef.current);
      recognition.lang = langConfig.recognitionLocale || "en-IN";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      // Track session data
      activeSessionRef.current = {
        baseText: currentFieldValue || "",
        finalizedSegments: [],
        sessionActive: true,
      };

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interimCombined = "";
        let newFinalizedChunk = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript || "";

          if (result.isFinal) {
            newFinalizedChunk += (newFinalizedChunk ? " " : "") + transcript.trim();
          } else {
            interimCombined += (interimCombined ? " " : "") + transcript;
          }
        }

        // Process newly finalized text
        if (newFinalizedChunk) {
          activeSessionRef.current.finalizedSegments.push(newFinalizedChunk);

          const base = activeSessionRef.current.baseText.trim();
          const allFinalized = activeSessionRef.current.finalizedSegments.join(" ").trim();

          const combined = base
            ? `${base}${/[.!?,:;]$/.test(base) ? " " : " "}${allFinalized}`
            : allFinalized;

          if (onFinalRef.current) {
            onFinalRef.current(combined, newFinalizedChunk);
          }
        }

        // Update interim transcript
        const currentInterim = interimCombined.trim();
        setInterimText(currentInterim);
        if (onInterimRef.current) {
          onInterimRef.current(currentInterim);
        }
      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        activeSessionRef.current.sessionActive = false;

        let userMsg = t("voice.errorGeneric");
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          userMsg =
            t("voice.errorPermission");
        } else if (event.error === "no-speech") {
          userMsg = t("voice.errorNoSpeech");
        } else if (event.error === "audio-capture") {
          userMsg = t("voice.errorAudio");
        } else if (event.error === "network") {
          userMsg =
            t("voice.errorNetwork");
        } else if (event.error === "aborted") {
          // Normal manual cancellation, don't show alarming error
          return;
        }

        setRecognitionError(userMsg);
        setIsListening(false);
        setInterimText("");
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText("");
        activeSessionRef.current.sessionActive = false;
        recognitionRef.current = null;
      };

      try {
        recognition.start();
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
        setRecognitionError(t("voice.errorStartMic"));
        setIsListening(false);
      }
    },
    [isRecognitionSupported, stopListening, t]
  );

  /*
   * -------------------------------------------------------------
   * STOP SPEECH SYNTHESIS
   * -------------------------------------------------------------
   */
  const stopSpeaking = useCallback(() => {
    isCancelledRef.current = true;
    utteranceQueueRef.current = [];
    if (isSynthesisSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    setIsSpeaking(false);
    setSpeakingId(null);
  }, [isSynthesisSupported]);

  /*
   * -------------------------------------------------------------
   * SPEAK TEXT WITH TEXT-TO-SPEECH
   * -------------------------------------------------------------
   */
  const speakText = useCallback(
    ({ text, language: targetLang, messageId = "default" }) => {
      if (!isSynthesisSupported) {
        setSpeechError(t("voice.errorUnsupportedSynthesis"));
        return;
      }

      stopSpeaking();
      setSpeechError("");
      isCancelledRef.current = false;

      const cleaned = cleanTextForSpeech(text);
      if (!cleaned) {
        setSpeechError(t("voice.errorNoReadable"));
        return;
      }

      const langConfig = getLanguage(targetLang || languageRef.current);
      const targetLocale = langConfig.speechLocale || "en-IN";

      // Look up voice
      const currentVoices =
        voices.length > 0
          ? voices
          : window.speechSynthesis.getVoices() || [];

      const voice = findMatchingVoice(currentVoices, targetLocale);

      // Honest voice-availability check for non-English languages
      if (!voice && (targetLocale.startsWith("kn") || targetLocale.startsWith("hi"))) {
        const langName = langConfig.nativeName || langConfig.label;
        setSpeechError(
          t("voice.errorNoVoice", { lang: langName })
        );
        return;
      }

      // Chunk long legal responses by sentences to avoid platform timeout / cutoffs
      const sentenceChunks = cleaned
        .split(/(?<=[.?!;:\n])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const chunks = sentenceChunks.length > 0 ? sentenceChunks : [cleaned];

      utteranceQueueRef.current = chunks;
      setIsSpeaking(true);
      setSpeakingId(messageId);

      let chunkIndex = 0;

      function speakNextChunk() {
        if (isCancelledRef.current) return;
        if (chunkIndex >= chunks.length) {
          setIsSpeaking(false);
          setSpeakingId(null);
          return;
        }

        const chunkText = chunks[chunkIndex];
        chunkIndex += 1;

        const utterance = new SpeechSynthesisUtterance(chunkText);
        utterance.lang = targetLocale;
        if (voice) {
          utterance.voice = voice;
        }
        utterance.rate = 1.0;
        utterance.pitch = 1.0;

        utterance.onend = () => {
          if (!isCancelledRef.current) {
            speakNextChunk();
          }
        };

        utterance.onerror = (e) => {
          if (e.error !== "canceled" && e.error !== "interrupted") {
            console.warn("Speech synthesis chunk error:", e);
            setSpeechError(t("voice.errorPlayback"));
          }
          setIsSpeaking(false);
          setSpeakingId(null);
        };

        try {
          window.speechSynthesis.speak(utterance);
        } catch (err) {
          console.error("Speech synthesis speak call failed:", err);
          setSpeechError(t("voice.errorStartPlayback"));
          setIsSpeaking(false);
          setSpeakingId(null);
        }
      }

      speakNextChunk();
    },
    [isSynthesisSupported, voices, stopSpeaking, t]
  );

  /*
   * -------------------------------------------------------------
   * CLEANUP ON UNMOUNT
   * -------------------------------------------------------------
   */
  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    // Recognition
    isRecognitionSupported,
    isListening,
    interimText,
    recognitionError,
    startListening,
    stopListening,
    clearRecognitionError: () => setRecognitionError(""),

    // Synthesis
    isSynthesisSupported,
    isSpeaking,
    speakingId,
    speechError,
    speakText,
    stopSpeaking,
    clearSpeechError: () => setSpeechError(""),
    availableVoices: voices,
  };
}
