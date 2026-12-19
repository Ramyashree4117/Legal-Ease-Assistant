import test, { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getTemplates, generateDraft, exportDocx } from "../controllers/generator.js";

function mockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    sentData: null,
    headers,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(data) {
      res.sentData = data;
      return res;
    },
    setHeader(key, val) {
      headers[key] = val;
      return res;
    },
    send(buf) {
      res.sentData = buf;
      return res;
    }
  };
  return res;
}

describe("Generator Controller Endpoint Logic", () => {
  it("getTemplates returns the supported template list", async () => {
    const req = { user: { _id: "user123", role: "CITIZEN" } };
    const res = mockRes();

    await getTemplates(req, res);

    assert.equal(res.statusCode, 200);
    assert.ok(res.sentData.templates);
    assert.ok(Array.isArray(res.sentData.templates));
    const rental = res.sentData.templates.find(t => t.id === "rental_deposit_request");
    assert.ok(rental);
    assert.equal(rental.name, "Rental Deposit Refund Request Letter");
    assert.ok(rental.required_fields.includes("sender"));
    assert.ok(rental.required_fields.includes("amount"));
  });

  it("generateDraft rejects missing validated input", async () => {
    const req = { user: { _id: "user123", role: "CITIZEN" } };
    const res = mockRes();

    await generateDraft(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.sentData.message, "Invalid request payload");
  });

  it("exportDocx rejects requests without content", async () => {
    const req = { body: {}, user: { _id: "user123", role: "CITIZEN" } };
    const res = mockRes();

    await exportDocx(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.sentData.message, "Document content is required for export");
  });
});
