import unittest
from pydantic import ValidationError
from app.routes.ai import ChatRequest, ExplainRequest
from app.services.ai import fallback_chat, fallback_explain


class TestMultilingualSupport(unittest.TestCase):
    def test_chat_request_valid_locales(self):
        for loc in ["en-IN", "kn-IN", "hi-IN", "en"]:
            req = ChatRequest(message="What is the limitation period?", language=loc)
            self.assertIn(req.language, ["en-IN", "kn-IN", "hi-IN"])

    def test_chat_request_rejects_unsupported_locale(self):
        for invalid in ["fr-FR", "de-DE", "es-ES", "random_locale"]:
            with self.assertRaises(ValidationError):
                ChatRequest(message="Test question", language=invalid)

    def test_chat_request_defaults_to_en_in(self):
        req = ChatRequest(message="Test question without explicit language")
        self.assertEqual(req.language, "en-IN")

    def test_explain_request_valid_locales(self):
        req = ExplainRequest(question="How to file an FIR?", language="kn-IN")
        self.assertEqual(req.language, "kn-IN")

    def test_fallback_chat_kannada(self):
        response = fallback_chat(
            message="ಬಾಡಿಗೆ ಠೇವಣಿ ಮರುಪಾವತಿ ಹೇಗೆ ಪಡೆಯುವುದು?",
            role="CITIZEN",
            location="Bengaluru",
            case_context=None,
            knowledge=[],
            language="kn-IN"
        )
        self.assertIn("ಸಾಮಾನ್ಯ ಕಾನೂನು ಮಾಹಿತಿ", response)
        self.assertIn("ವಕೀಲರ ಅಧಿಕೃತ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ", response)

    def test_fallback_chat_hindi(self):
        response = fallback_chat(
            message="किराया जमा राशि कैसे वापस पाएं?",
            role="CITIZEN",
            location="Delhi",
            case_context=None,
            knowledge=[],
            language="hi-IN"
        )
        self.assertIn("सामान्य कानूनी जानकारी", response)
        self.assertIn("कानूनी प्रतिनिधित्व नहीं", response)

    def test_fallback_chat_english(self):
        response = fallback_chat(
            message="How to get deposit refund?",
            role="CITIZEN",
            location="Tumakuru",
            case_context=None,
            knowledge=[],
            language="en-IN"
        )
        self.assertIn("general legal information", response)
        self.assertIn("not legal representation", response)

    def test_fallback_chat_answers_jurisdiction_question(self):
        response = fallback_chat(
            message="What is meant by Jurisdiction",
            role="CITIZEN",
            location="Bengaluru",
            case_context=None,
            knowledge=[],
            language="en-IN"
        )
        self.assertIn("What is Jurisdiction?", response)
        self.assertIn("Territorial Jurisdiction", response)

    def test_fallback_chat_answers_article_21(self):
        response = fallback_chat(
            message="What is the meaning of article 21",
            role="CITIZEN",
            location="Bengaluru",
            case_context=None,
            knowledge=[],
            language="en-IN"
        )
        self.assertIn("Article 21", response)
        self.assertIn("Life and Personal Liberty", response)
        self.assertNotIn("Suggested next steps:", response)

    def test_fallback_chat_prioritizes_case_document_over_textbook_definition(self):
        response = fallback_chat(
            message="What is the jurisdiction in this agreement?",
            role="CITIZEN",
            location="Bengaluru",
            case_context={
                "title": "Software Services Agreement",
                "documents": [
                    {
                        "name": "NDA.pdf",
                        "extractedText": "Clause 14. Governing Law and Jurisdiction: Courts in Mumbai, Maharashtra shall have exclusive jurisdiction."
                    }
                ],
            },
            knowledge=[],
            language="en-IN"
        )
        self.assertIn("Courts in Mumbai", response)
        self.assertNotIn("What is Jurisdiction?", response)
        self.assertNotIn("Suggested next steps:", response)

    def test_fallback_chat_error_retry_when_unknown_concept_and_no_llm(self):
        response = fallback_chat(
            message="What is doctrine of promissory estoppel?",
            role="CITIZEN",
            location="Bengaluru",
            case_context=None,
            knowledge=[],
            language="en-IN"
        )
        self.assertIn("GEMINI_API_KEY", response)
        self.assertNotIn("Suggested next steps:", response)

    def test_fallback_explain_kannada(self):
        response = fallback_explain(
            question="ಬಾಡಿಗೆ ಒಪ್ಪಂದ ಕಾರ್ಯವಿಧಾನ",
            location="Bengaluru",
            knowledge=[],
            language="kn-IN"
        )
        self.assertIn("ಕಾರ್ಯವಿಧಾನದ ಮಾರ್ಗದರ್ಶನ", response)

    def test_fallback_explain_hindi(self):
        response = fallback_explain(
            question="किराया समझौता प्रक्रिया",
            location="Delhi",
            knowledge=[],
            language="hi-IN"
        )
        self.assertIn("प्रक्रिया संबंधी मार्गदर्शन", response)


if __name__ == "__main__":
    unittest.main()
