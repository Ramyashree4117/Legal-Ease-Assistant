import unittest
from unittest.mock import patch

from app.routes.ai import SummarizeRequest, summarize


class TestDocumentSummarization(unittest.TestCase):
    def setUp(self):
        self.text = (
            "This agreement is effective on 01/02/2026. The tenant shall pay INR 25,000 as monthly rent. "
            "Either party may terminate this agreement by giving 30 days notice. "
            "The parties agree to resolve disputes in the competent court. "
        ) * 8

    def test_returns_extract_summary_when_gemini_is_not_configured(self):
        with patch("app.routes.ai.gemini_generate", return_value=None):
            result = summarize(SummarizeRequest(text=self.text, title="Lease Agreement"))
        self.assertEqual(result["method"], "extractive-fallback")
        self.assertIn("## Key points found", result["summary"])
        self.assertIn("INR 25,000", result["summary"])
        self.assertIn("01/02/2026", result["summary"])

    def test_returns_gemini_markdown_when_available(self):
        with patch("app.routes.ai.gemini_generate", return_value="## Summary\\n\\n- Payment is due monthly.") as mock_gen:
            result = summarize(SummarizeRequest(text=self.text, title="Lease Agreement"))
        self.assertEqual(result["method"], "gemini")
        self.assertIn("## Summary", result["summary"])
        self.assertEqual(mock_gen.call_count, 1)
        self.assertEqual(mock_gen.call_args.kwargs.get("thinking_budget"), 0)

    def test_multi_chunk_summarization_consolidates_parallel_chunks(self):
        long_text = ("Clause 1: Rent is INR 25,000 due on the 5th. " * 2200).strip()
        with patch("app.routes.ai.gemini_generate", side_effect=["Part 1 summary", "Part 2 summary", "## Final Summary"]) as mock_gen:
            result = summarize(SummarizeRequest(text=long_text, title="Long Lease"))
        self.assertEqual(result["method"], "gemini")
        self.assertEqual(result["summary"], "## Final Summary")
        self.assertEqual(mock_gen.call_count, 3)

    def test_summarize_translates_to_kannada_and_hindi(self):
        with patch("app.routes.ai.gemini_generate", return_value="## ಸಾರಾಂಶ") as mock_gen:
            result = summarize(SummarizeRequest(text=self.text, title="Lease Agreement", language="kn-IN"))
        self.assertEqual(result["language"], "kn-IN")
        self.assertIn("Kannada", mock_gen.call_args.args[0])

        with patch("app.routes.ai.gemini_generate", return_value=None), \
             patch("app.routes.ai._translate_lines_parallel", return_value=["ಅನುವಾದಿತ ಅಂಶ"]):
            fallback_kn = summarize(SummarizeRequest(text=self.text, title="Lease Agreement", language="kn-IN"))
        self.assertIn("## ದಾಖಲೆಯ ಅವಲೋಕನ", fallback_kn["summary"])
        self.assertIn("ಅನುವಾದಿತ ಅಂಶ", fallback_kn["summary"])

        with patch("app.routes.ai.gemini_generate", return_value=None), \
             patch("app.routes.ai._translate_lines_parallel", return_value=["अनुवादित बिंदु"]):
            fallback_hi = summarize(SummarizeRequest(text=self.text, title="Lease Agreement", language="hi-IN"))
        self.assertIn("## दस्तावेज़ का अवलोकन", fallback_hi["summary"])
        self.assertIn("अनुवादित बिंदु", fallback_hi["summary"])


if __name__ == "__main__":
    unittest.main()
