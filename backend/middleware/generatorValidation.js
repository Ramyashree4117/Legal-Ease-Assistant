import mongoose from "mongoose";

const ALLOWED_TEMPLATES = new Set([
  "rental_deposit_request",
  "landlord_repair_notice",
  "consumer_complaint_notice",
  "unauthorized_transaction_dispute",
  "unpaid_dues_demand",
  "cheque_bounce_notice",
  "promissory_note_demand",
  "employment_settlement_request",
  "service_termination_notice",
  "nda_breach_cease_desist"
]);
const ALLOWED_CURRENCIES = new Set(["INR", "USD", "EUR", "GBP", "CAD", "AUD", "SGD", "AED"]);
const ALLOWED_LANGUAGES = new Set(["en", "en-in", "kn-in", "hi-in"]);

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateRentalDepositRequest(req, res, next) {
  const errors = {};
  const body = req.body || {};

  // Template validation
  const template = typeof body.template === "string" ? body.template.trim() : "";
  if (!template) {
    errors.template = "Template is required";
  } else if (!ALLOWED_TEMPLATES.has(template)) {
    errors.template = `Unsupported template '${template}'. Allowed: ${Array.from(ALLOWED_TEMPLATES).join(", ")}`;
  }

  // Language validation
  let language = "en";
  if (body.language !== undefined && body.language !== null && body.language !== "") {
    if (typeof body.language !== "string" || !ALLOWED_LANGUAGES.has(body.language.trim().toLowerCase())) {
      errors.language = `Unsupported language. Allowed: ${Array.from(ALLOWED_LANGUAGES).join(", ")}`;
    } else {
      const lower = body.language.trim().toLowerCase();
      language = lower === "en" ? "en" : (lower === "en-in" ? "en-IN" : (lower === "kn-in" ? "kn-IN" : (lower === "hi-in" ? "hi-IN" : body.language.trim())));
    }
  }

  // Sender name
  const sender = typeof body.sender === "string" ? body.sender.trim() : "";
  if (!sender) {
    errors.sender = "Sender name is required";
  } else if (sender.length > 200) {
    errors.sender = "Sender name must be 200 characters or fewer";
  }

  // Recipient name
  const recipient = typeof body.recipient === "string" ? body.recipient.trim() : "";
  if (!recipient) {
    errors.recipient = "Recipient name is required";
  } else if (recipient.length > 200) {
    errors.recipient = "Recipient name must be 200 characters or fewer";
  }

  // Currency validation
  const currency = typeof body.currency === "string" ? body.currency.trim().toUpperCase() : "";
  if (!currency) {
    errors.currency = "Currency is required";
  } else if (!ALLOWED_CURRENCIES.has(currency)) {
    errors.currency = `Unsupported currency '${currency}'. Allowed: ${Array.from(ALLOWED_CURRENCIES).join(", ")}`;
  }

  // Amount validation (numeric representation, positive, non-zero, bounded)
  let numericAmount = null;
  if (body.amount === undefined || body.amount === null || body.amount === "") {
    errors.amount = "Deposit amount is required";
  } else {
    const rawAmount = String(body.amount).trim();
    const parsed = Number(rawAmount);
    if (isNaN(parsed) || !isFinite(parsed)) {
      errors.amount = "Deposit amount must be a valid number";
    } else if (parsed <= 0) {
      errors.amount = "Deposit amount must be greater than zero";
    } else if (parsed > 100_000_000) {
      errors.amount = "Deposit amount exceeds maximum allowed limit (100,000,000)";
    } else {
      // Precision check (max 2 decimal places)
      const parts = rawAmount.split(".");
      if (parts.length === 2 && parts[1].length > 2) {
        errors.amount = "Deposit amount cannot have more than 2 decimal places";
      } else {
        numericAmount = Math.round(parsed * 100) / 100;
      }
    }
  }

  // Location validation
  const location = typeof body.location === "string" ? body.location.trim() : "";
  if (!location) {
    errors.location = "Location is required";
  } else if (location.length > 300) {
    errors.location = "Location must be 300 characters or fewer";
  }

  // Issue validation
  const issue = typeof body.issue === "string" ? body.issue.trim() : "";
  if (!issue) {
    errors.issue = "Issue description is required";
  } else if (issue.length < 5) {
    errors.issue = "Issue description must be at least 5 characters long";
  } else if (issue.length > 2000) {
    errors.issue = "Issue description must be 2000 characters or fewer";
  }

  // Outcome validation
  const outcome = typeof body.outcome === "string" ? body.outcome.trim() : "";
  if (!outcome) {
    errors.outcome = "Requested outcome is required";
  } else if (outcome.length < 5) {
    errors.outcome = "Requested outcome must be at least 5 characters long";
  } else if (outcome.length > 2000) {
    errors.outcome = "Requested outcome must be 2000 characters or fewer";
  }

  // Optional string fields
  const propertyAddress = typeof body.propertyAddress === "string" ? body.propertyAddress.trim() : "";
  if (propertyAddress.length > 500) {
    errors.propertyAddress = "Property address must be 500 characters or fewer";
  }

  const rentalAgreementDetails = typeof body.rentalAgreementDetails === "string" ? body.rentalAgreementDetails.trim() : "";
  if (rentalAgreementDetails.length > 1000) {
    errors.rentalAgreementDetails = "Rental agreement details must be 1000 characters or fewer";
  }

  const deductionsCommunicated = typeof body.deductionsCommunicated === "string" ? body.deductionsCommunicated.trim() : "";
  if (deductionsCommunicated.length > 1000) {
    errors.deductionsCommunicated = "Deductions communicated must be 1000 characters or fewer";
  }

  const additionalFacts = typeof body.additionalFacts === "string" ? body.additionalFacts.trim() : "";
  if (additionalFacts.length > 2000) {
    errors.additionalFacts = "Additional facts must be 2000 characters or fewer";
  }

  // Dates validation
  let vacatedDate = "";
  if (body.vacatedDate) {
    const vStr = String(body.vacatedDate).trim();
    if (!DATE_REGEX.test(vStr) || isNaN(Date.parse(vStr))) {
      errors.vacatedDate = "Vacated date must be a valid date in YYYY-MM-DD format";
    } else {
      const vDate = new Date(vStr);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (vDate > today) {
        errors.vacatedDate = "Vacated date cannot be in the future";
      } else {
        vacatedDate = vStr;
      }
    }
  }

  let expectedReturnDate = "";
  if (body.expectedReturnDate) {
    const eStr = String(body.expectedReturnDate).trim();
    if (!DATE_REGEX.test(eStr) || isNaN(Date.parse(eStr))) {
      errors.expectedReturnDate = "Expected return date must be a valid date in YYYY-MM-DD format";
    } else {
      expectedReturnDate = eStr;
      if (vacatedDate && new Date(expectedReturnDate) < new Date(vacatedDate)) {
        errors.expectedReturnDate = "Expected return date cannot be earlier than vacated date";
      }
    }
  }

  // Case ID validation (optional)
  let caseId = null;
  if (body.caseId) {
    const cStr = String(body.caseId).trim();
    if (!mongoose.Types.ObjectId.isValid(cStr)) {
      errors.caseId = "Invalid case ID format";
    } else {
      caseId = cStr;
    }
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      message: "Validation failed",
      errors
    });
  }

  // Strict whitelist assignment: safe normalized payload without untrusted extra fields
  req.validatedDraftInput = {
    template,
    language,
    sender,
    recipient,
    amount: numericAmount,
    currency,
    location,
    issue,
    outcome,
    propertyAddress,
    rentalAgreementDetails,
    deductionsCommunicated,
    additionalFacts,
    vacatedDate,
    expectedReturnDate,
    caseId
  };

  next();
}
