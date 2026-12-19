import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateRentalDepositRequest } from "../middleware/generatorValidation.js";

function mockReq(body = {}) {
  return {
    body,
    user: { _id: "60d5ec49f1b2c8b1f8e4e1a1", role: "CITIZEN", location: "Tumakuru, Karnataka" }
  };
}

function mockRes() {
  const res = {
    statusCode: 200,
    sentData: null,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(data) {
      res.sentData = data;
      return res;
    }
  };
  return res;
}

describe("Backend AI Language Validation", () => {
  it("chat controller accepts valid languages: en-IN, kn-IN, hi-IN, and en", async () => {
    const { chat } = await import("../controllers/ai.js");
    const validLocales = ["en-IN", "kn-IN", "hi-IN", "en"];

    for (const loc of validLocales) {
      const req = mockReq({ message: "Legal question", language: loc });
      const res = mockRes();

      // Note: Upstream call to AI service might fail if service not running,
      // but validation error (400) MUST NOT be returned for valid locales.
      await chat(req, res);
      assert.notEqual(res.statusCode, 400, `Locale ${loc} should not return 400`);
    }
  });

  it("chat controller rejects unsupported language with 400", async () => {
    const { chat } = await import("../controllers/ai.js");
    const invalidLocales = ["fr-FR", "de-DE", "zh-CN", "invalid_lang"];

    for (const loc of invalidLocales) {
      const req = mockReq({ message: "Legal question", language: loc });
      const res = mockRes();

      await chat(req, res);
      assert.equal(res.statusCode, 400, `Expected 400 for unsupported locale: ${loc}`);
      assert.equal(res.sentData.message, "Unsupported language. Allowed: en-IN, kn-IN, hi-IN");
    }
  });

  it("chat controller defaults to en-IN when language is omitted", async () => {
    const { chat } = await import("../controllers/ai.js");
    const req = mockReq({ message: "Legal question" }); // no language field
    const res = mockRes();

    await chat(req, res);
    // Should not fail with 400
    assert.notEqual(res.statusCode, 400);
  });
});

describe("Generator Validation Middleware Multilingual Support", () => {
  const validFixture = {
    template: "rental_deposit_request",
    sender: "Ramesh Tenant",
    recipient: "Suresh Landlord",
    amount: "25000",
    currency: "INR",
    location: "Bengaluru, Karnataka",
    issue: "Rental deposit refund not received after vacating.",
    outcome: "Demand full deposit return within 15 days."
  };

  it("accepts multilingual languages: en-IN, kn-IN, hi-IN, and en", (t, done) => {
    const testCases = ["en-IN", "kn-IN", "hi-IN", "en"];
    let count = 0;

    for (const loc of testCases) {
      const req = mockReq({ ...validFixture, language: loc });
      const res = mockRes();

      validateRentalDepositRequest(req, res, () => {
        assert.equal(res.statusCode, 200);
        assert.ok(req.validatedDraftInput);
        assert.equal(req.validatedDraftInput.language, loc);
        count++;
        if (count === testCases.length) done();
      });
    }
  });

  it("rejects unsupported language in generator with 400", () => {
    const req = mockReq({ ...validFixture, language: "es-ES" });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.language);
  });
});
