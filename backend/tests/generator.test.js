import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateRentalDepositRequest } from "../middleware/generatorValidation.js";

function mockReq(body = {}) {
  return {
    body,
    user: { _id: "60d5ec49f1b2c8b1f8e4e1a1", role: "CITIZEN" }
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

describe("Backend Generator Validation Middleware", () => {
  const validFixture = {
    template: "rental_deposit_request",
    language: "en",
    sender: "Example Tenant",
    recipient: "Example Landlord",
    amount: "20000",
    currency: "INR",
    location: "Tumakuru, Karnataka",
    issue: "My rental deposit has not been returned after vacating the property.",
    outcome: "Request return of the deposit and an explanation of any proposed deductions."
  };

  it("passes validation for valid rental deposit form", (t, done) => {
    const req = mockReq({ ...validFixture });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {
      assert.equal(res.statusCode, 200);
      assert.ok(req.validatedDraftInput);
      assert.equal(req.validatedDraftInput.sender, "Example Tenant");
      assert.equal(req.validatedDraftInput.recipient, "Example Landlord");
      assert.equal(req.validatedDraftInput.amount, 20000);
      assert.equal(req.validatedDraftInput.currency, "INR");
      assert.equal(req.validatedDraftInput.template, "rental_deposit_request");
      done();
    });
  });

  it("rejects missing required fields with field-specific errors", () => {
    const req = mockReq({});
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.equal(res.sentData.message, "Validation failed");
    assert.ok(res.sentData.errors.template);
    assert.ok(res.sentData.errors.sender);
    assert.ok(res.sentData.errors.recipient);
    assert.ok(res.sentData.errors.amount);
    assert.ok(res.sentData.errors.currency);
    assert.ok(res.sentData.errors.location);
    assert.ok(res.sentData.errors.issue);
    assert.ok(res.sentData.errors.outcome);
  });

  it("rejects whitespace-only strings", () => {
    const req = mockReq({
      ...validFixture,
      sender: "   ",
      issue: "     \n\t "
    });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.sender);
    assert.ok(res.sentData.errors.issue);
  });

  it("rejects invalid, negative, zero, and out-of-range amounts", () => {
    const invalidAmounts = ["-100", "0", "abc", "100000001", "10.999"];

    for (const amt of invalidAmounts) {
      const req = mockReq({ ...validFixture, amount: amt });
      const res = mockRes();
      validateRentalDepositRequest(req, res, () => {});
      assert.equal(res.statusCode, 400, `Expected 400 for amount: ${amt}`);
      assert.ok(res.sentData.errors.amount, `Expected error key for amount: ${amt}`);
    }
  });

  it("rejects unsupported currency", () => {
    const req = mockReq({ ...validFixture, currency: "DOGECOIN" });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.currency);
  });

  it("rejects unsupported template", () => {
    const req = mockReq({ ...validFixture, template: "unknown_template" });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.template);
  });

  it("rejects oversized text fields", () => {
    const longString = "A".repeat(2001);
    const req = mockReq({ ...validFixture, issue: longString });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.issue);
  });

  it("validates optional dates and prevents future vacated date", () => {
    const futureDate = "2099-01-01";
    const req = mockReq({ ...validFixture, vacatedDate: futureDate });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.vacatedDate);
  });

  it("rejects expectedReturnDate earlier than vacatedDate", () => {
    const req = mockReq({
      ...validFixture,
      vacatedDate: "2024-05-15",
      expectedReturnDate: "2024-05-01"
    });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {});

    assert.equal(res.statusCode, 400);
    assert.ok(res.sentData.errors.expectedReturnDate);
  });

  it("strips unexpected request properties to prevent mass assignment", (t, done) => {
    const req = mockReq({
      ...validFixture,
      isAdmin: true,
      role: "SUPER_ADMIN",
      filePath: "/etc/passwd",
      internalFlag: "EVIL"
    });
    const res = mockRes();

    validateRentalDepositRequest(req, res, () => {
      assert.equal(res.statusCode, 200);
      assert.equal(req.validatedDraftInput.isAdmin, undefined);
      assert.equal(req.validatedDraftInput.role, undefined);
      assert.equal(req.validatedDraftInput.filePath, undefined);
      assert.equal(req.validatedDraftInput.internalFlag, undefined);
      done();
    });
  });
});

describe("Generator DOCX Export and Save Validation", () => {
  it("rejects DOCX export with missing or empty content", async () => {
    const { exportDocx } = await import("../controllers/generator.js");
    const req = mockReq({ content: "   " });
    const res = mockRes();

    await exportDocx(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.sentData.message, "Document content is required for export");
  });

  it("rejects DOCX export with oversized content", async () => {
    const { exportDocx } = await import("../controllers/generator.js");
    const req = mockReq({ content: "x".repeat(50001) });
    const res = mockRes();

    await exportDocx(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.sentData.message, "Document content exceeds maximum export limit");
  });

  it("rejects save generated document with empty content", async () => {
    const { saveGeneratedDocument } = await import("../controllers/generator.js");
    const req = mockReq({ content: "" });
    const res = mockRes();

    await saveGeneratedDocument(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.sentData.message, "Document content is required");
  });
});

