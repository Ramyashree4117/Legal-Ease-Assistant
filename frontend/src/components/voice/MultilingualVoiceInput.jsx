import { useCallback, useRef } from "react";
import { Mic, MicOff, Volume2, Square, AlertCircle, Sparkles } from "lucide-react";
import { useSpeech } from "./useSpeech";
import { useLanguage } from "../../context/LanguageContext";
import {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  getLanguage,
} from "../../services/languages";
import "./MultilingualVoiceInput.css";

/**
 * Reusable Multilingual Voice-Enabled Text Input for LegalEase forms.
 * Supports keyboard entry, Speech Recognition (dictation), and optional Speech Playback.
 */
export default function MultilingualVoiceInput({
  value = "",
  onChange,
  language = DEFAULT_LANGUAGE,
  onLanguageChange,
  label,
  id,
  name,
  placeholder,
  rows = 3,
  disabled = false,
  readOnly = false,
  required = false,
  showLanguageSelector = true,
  showMic = true,
  showSpeak = false,
  error = "",
  className = "",
  speechId = "voice-input",
}) {
  const textareaRef = useRef(null);
  const { t } = useLanguage();

  const handleFinalTranscript = useCallback(
    (combinedText) => {
      if (onChange && !readOnly && !disabled) {
        onChange(combinedText);
      }
    },
    [onChange, readOnly, disabled]
  );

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
    speechError,
    speakText,
    stopSpeaking,
  } = useSpeech({
    language,
    onFinalTranscript: handleFinalTranscript,
  });

  const activeLangConfig = getLanguage(language);
  const effectivePlaceholder = placeholder || t("voice.typeOrSpeak");

  function toggleListening() {
    if (disabled || readOnly) return;
    clearRecognitionError();

    if (isListening) {
      stopListening();
    } else {
      startListening(value);
    }
  }

  function toggleSpeaking() {
    if (!value || !value.trim()) return;

    if (isSpeaking) {
      stopSpeaking();
    } else {
      speakText({
        text: value,
        language,
        messageId: speechId,
      });
    }
  }

  function handleLangSelect(event) {
    const newLang = event.target.value;
    if (isListening) {
      stopListening();
    }
    if (onLanguageChange) {
      onLanguageChange(newLang);
    }
  }

  const generatedId = id || (name ? `input-${name}` : undefined);

  return (
    <div className={`voice-input-wrapper ${className}`.trim()}>
      {(label || showLanguageSelector) && (
        <div className="voice-input-header">
          {label && (
            <label htmlFor={generatedId} className="voice-input-label">
              <span>{label}</span>
              {required && <span className="voice-input-required">*</span>}
            </label>
          )}

          {showLanguageSelector && (
            <div className="voice-input-controls">
              <select
                aria-label={`Language for ${label || "voice input"}`}
                value={language}
                onChange={handleLangSelect}
                disabled={disabled || isListening}
                className="voice-language-select"
                title={t("voice.selectLanguage")}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <div
        className={`voice-box ${isListening ? "is-listening" : ""} ${
          error ? "has-error" : ""
        }`}
      >
        <textarea
          ref={textareaRef}
          id={generatedId}
          name={name}
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          placeholder={effectivePlaceholder}
          rows={rows}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          className="voice-textarea"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${generatedId}-error`
              : isListening
              ? `${generatedId}-status`
              : undefined
          }
        />

        <div className="voice-bottom-bar">
          {/* Live listening indicator */}
          {isListening ? (
            <div
              id={`${generatedId}-status`}
              className="voice-status-indicator"
              aria-live="polite"
            >
              <span className="voice-pulse-dot" />
              <span>{t("voice.listeningInput", { lang: activeLangConfig.nativeName || activeLangConfig.label })}</span>
            </div>
          ) : (
            <div />
          )}

          <div className="voice-actions-group">
            {/* Optional TTS Playback */}
            {showSpeak && isSynthesisSupported && value && value.trim() && (
              <button
                type="button"
                className="voice-action-btn"
                onClick={toggleSpeaking}
                disabled={disabled}
                aria-label={
                  isSpeaking
                    ? t("voice.stopReading")
                    : t("voice.readIn", { lang: activeLangConfig.label })
                }
                title={isSpeaking ? "Stop speaking" : "Listen aloud"}
              >
                {isSpeaking ? <Square size={13} /> : <Volume2 size={13} />}
                <span>{isSpeaking ? t("voice.stop") : t("voice.listen")}</span>
              </button>
            )}

            {/* Speech-to-text Dictation Button */}
            {showMic && isRecognitionSupported && !readOnly && (
              <button
                type="button"
                className={`voice-action-btn ${isListening ? "active-mic" : ""}`}
                onClick={toggleListening}
                disabled={disabled}
                aria-pressed={isListening}
                aria-label={
                  isListening
                    ? t("voice.stopRecording")
                    : t("voice.speakIn", { lang: activeLangConfig.label })
                }
                title={
                  isListening
                    ? t("voice.stopRecording")
                    : t("voice.dictateIn", { lang: activeLangConfig.label })
                }
              >
                {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                <span>{isListening ? t("voice.stop") : t("voice.dictate")}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Interim Transcription preview */}
      {isListening && interimText && (
        <div className="voice-interim-badge" aria-live="polite">
          <Sparkles size={13} style={{ color: "var(--brand2, #4765b2)", marginTop: 2 }} />
          <span>{interimText}</span>
        </div>
      )}

      {/* Recognition or Synthesis error notices */}
      {recognitionError && (
        <div className="voice-error-banner" role="alert">
          <AlertCircle size={14} />
          <span>{recognitionError}</span>
        </div>
      )}

      {speechError && (
        <div className="voice-error-banner" role="alert">
          <AlertCircle size={14} />
          <span>{speechError}</span>
        </div>
      )}

      {/* Field validation error */}
      {error && (
        <span id={`${generatedId}-error`} className="voice-field-error">
          {error}
        </span>
      )}
    </div>
  );
}
