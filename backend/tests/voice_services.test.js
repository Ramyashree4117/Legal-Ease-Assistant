import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cleanTextForSpeech,
  findMatchingVoice,
  getLanguage,
  isSupportedLanguage,
} from "../../frontend/src/services/languages.js";

describe("Frontend Voice Services and Language Helpers", () => {
  it("getLanguage returns correct configurations for en-IN, kn-IN, and hi-IN", () => {
    const en = getLanguage("en-IN");
    assert.equal(en.id, "en-IN");
    assert.equal(en.recognitionLocale, "en-IN");
    assert.equal(en.speechLocale, "en-IN");

    const kn = getLanguage("kn-IN");
    assert.equal(kn.id, "kn-IN");
    assert.equal(kn.recognitionLocale, "kn-IN");
    assert.equal(kn.speechLocale, "kn-IN");
    assert.ok(kn.nativeName.includes("ಕನ್ನಡ"));

    const hi = getLanguage("hi-IN");
    assert.equal(hi.id, "hi-IN");
    assert.equal(hi.recognitionLocale, "hi-IN");
    assert.equal(hi.speechLocale, "hi-IN");
    assert.ok(hi.nativeName.includes("हिन्दी"));
  });

  it("getLanguage falls back safely to default en-IN for unknown or null languages", () => {
    assert.equal(getLanguage(null).id, "en-IN");
    assert.equal(getLanguage("").id, "en-IN");
    assert.equal(getLanguage("unknown_lang").id, "en-IN");
  });

  it("isSupportedLanguage validates supported vs unsupported languages", () => {
    assert.equal(isSupportedLanguage("en-IN"), true);
    assert.equal(isSupportedLanguage("kn-IN"), true);
    assert.equal(isSupportedLanguage("hi-IN"), true);
    assert.equal(isSupportedLanguage("en"), true);
    assert.equal(isSupportedLanguage("fr-FR"), false);
    assert.equal(isSupportedLanguage(""), false);
    assert.equal(isSupportedLanguage(null), false);
  });

  it("findMatchingVoice selects exact or prefix matching voice and never cross-contaminates", () => {
    const mockVoices = [
      { name: "Google UK English Female", lang: "en-GB" },
      { name: "Google US English", lang: "en-US" },
      { name: "Google हिन्दी", lang: "hi-IN" },
      { name: "Microsoft Ravi - Kannada", lang: "kn-IN" },
    ];

    // Kannada match
    const knVoice = findMatchingVoice(mockVoices, "kn-IN");
    assert.ok(knVoice);
    assert.equal(knVoice.name, "Microsoft Ravi - Kannada");

    // Hindi match
    const hiVoice = findMatchingVoice(mockVoices, "hi-IN");
    assert.ok(hiVoice);
    assert.equal(hiVoice.name, "Google हिन्दी");

    // English fallback to en- prefix
    const enVoice = findMatchingVoice(mockVoices, "en-IN");
    assert.ok(enVoice);
    assert.ok(enVoice.lang.startsWith("en"));

    // Missing voice (e.g. Tamil 'ta-IN') must return null, NOT an English or Hindi voice
    const missingVoice = findMatchingVoice(mockVoices, "ta-IN");
    assert.equal(missingVoice, null);
  });

  it("cleanTextForSpeech cleans markdown tags, headers, bullet points, and code blocks", () => {
    const rawMarkdown = `
# Legal Notice
Here is **important** information for *Mr. Ramesh*:
- First point regarding Section 138
- Second point with [Link to court](https://court.gov.in)
\`\`\`
hidden code block
\`\`\`
Use \`invoice #123\` for reference.
> Note: Consult a lawyer.
    `;

    const cleaned = cleanTextForSpeech(rawMarkdown);

    // Markdown header hash is stripped
    assert.ok(!cleaned.includes("# Legal Notice"));
    assert.ok(cleaned.includes("Legal Notice"));

    // Markdown bold/italics stripped
    assert.ok(!cleaned.includes("**"));
    assert.ok(!cleaned.includes("*Mr. Ramesh*"));
    assert.ok(cleaned.includes("important"));
    assert.ok(cleaned.includes("Mr. Ramesh"));

    // Code blocks stripped
    assert.ok(!cleaned.includes("```"));
    assert.ok(!cleaned.includes("hidden code block"));

    // URLs stripped while link text is kept
    assert.ok(!cleaned.includes("https://court.gov.in"));
    assert.ok(cleaned.includes("Link to court"));

    // Inline code backticks stripped
    assert.ok(!cleaned.includes("`"));
    assert.ok(cleaned.includes("invoice #123"));

    // List bullets and blockquotes stripped
    assert.ok(cleaned.includes("First point regarding Section 138"));
    assert.ok(cleaned.includes("Note: Consult a lawyer."));
  });
});
