/**
 * Authoritative Multilingual Configuration for LegalEase
 * Supported locales: en-IN, kn-IN, hi-IN
 */

export const SUPPORTED_LANGUAGES = [
  {
    id: "en-IN",
    code: "en-IN",
    name: "English (India)",
    label: "English",
    nativeName: "English",
    recognitionLocale: "en-IN",
    speechLocale: "en-IN",
    direction: "ltr",
  },
  {
    id: "kn-IN",
    code: "kn-IN",
    name: "ಕನ್ನಡ (Kannada)",
    label: "ಕನ್ನಡ (Kannada)",
    nativeName: "ಕನ್ನಡ",
    recognitionLocale: "kn-IN",
    speechLocale: "kn-IN",
    direction: "ltr",
  },
  {
    id: "hi-IN",
    code: "hi-IN",
    name: "हिन्दी (Hindi)",
    label: "हिन्दी (Hindi)",
    nativeName: "हिन्दी",
    recognitionLocale: "hi-IN",
    speechLocale: "hi-IN",
    direction: "ltr",
  },
];

export const DEFAULT_LANGUAGE = "en-IN";

const LANGUAGE_MAP = new Map(SUPPORTED_LANGUAGES.map((lang) => [lang.id, lang]));

/**
 * Returns language definition by ID, with fallback to default
 */
export function getLanguage(id) {
  if (!id) return LANGUAGE_MAP.get(DEFAULT_LANGUAGE);
  const normalized = String(id).trim();
  if (LANGUAGE_MAP.has(normalized)) {
    return LANGUAGE_MAP.get(normalized);
  }
  // Backward compatibility alias for "en" -> "en-IN", "kn" -> "kn-IN", "hi" -> "hi-IN"
  if (normalized === "en") return LANGUAGE_MAP.get("en-IN");
  if (normalized === "kn") return LANGUAGE_MAP.get("kn-IN");
  if (normalized === "hi") return LANGUAGE_MAP.get("hi-IN");
  return LANGUAGE_MAP.get(DEFAULT_LANGUAGE);
}

/**
 * Validates whether a language ID is supported
 */
export function isSupportedLanguage(id) {
  if (!id) return false;
  const normalized = String(id).trim();
  return (
    LANGUAGE_MAP.has(normalized) ||
    normalized === "en" ||
    normalized === "kn" ||
    normalized === "hi"
  );
}

/**
 * Matches installed SpeechSynthesis voices with preferred language locale.
 * Never selects an unrelated language voice (e.g. will NOT use an English voice for Kannada).
 */
export function findMatchingVoice(voices, locale) {
  if (!Array.isArray(voices) || voices.length === 0 || !locale) {
    return null;
  }

  const target = String(locale).toLowerCase().replace("_", "-");
  const targetPrefix = target.split("-")[0];

  // 1. Exact match e.g. "kn-in" === "kn-in"
  const exact = voices.find((v) => {
    const vLang = String(v.lang || "").toLowerCase().replace("_", "-");
    return vLang === target;
  });
  if (exact) return exact;

  // 2. Dialect match e.g. "kn" prefix
  const prefixMatch = voices.find((v) => {
    const vLang = String(v.lang || "").toLowerCase().replace("_", "-");
    const vPrefix = vLang.split("-")[0];
    return vPrefix === targetPrefix;
  });
  if (prefixMatch) return prefixMatch;

  return null;
}

/**
 * Strips markdown symbols, code blocks, headers, and URLs so speech synthesis reads cleanly
 */
export function cleanTextForSpeech(text) {
  if (!text || typeof text !== "string") return "";

  return text
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, "")
    // Remove inline code backticks
    .replace(/`([^`]+)`/g, "$1")
    // Remove markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Remove markdown headers at start of line e.g. # Header, ## Header
    .replace(/^#{1,6}\s+/gm, "")
    // Remove bold/italic markers
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    // Remove blockquote markers
    .replace(/^\s*>\s+/gm, "")
    // Remove bullet points / numbered list markers while keeping text
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    // Clean excessive spaces and newlines
    .replace(/\n{2,}/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}
