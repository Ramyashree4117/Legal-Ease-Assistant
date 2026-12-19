import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Sparkles,
  Download,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  RotateCcw,
  Info,
  ShieldAlert,
  Building,
  ShoppingBag,
  CreditCard,
  Briefcase,
  Wrench,
  AlertTriangle,
  ShieldCheck,
  Scale,
  Ban,
  FileCheck2,
  Volume2,
  Square
} from "lucide-react";
import api from "../services/api";
import PageHeader from "../components/common/PageHeader";
import MultilingualVoiceInput from "../components/voice/MultilingualVoiceInput";
import { useLanguage } from "../context/LanguageContext";

const TEMPLATES = [
  {
    id: "rental_deposit_request",
    name: "Rental Deposit Refund Request Letter",
    category: "Tenancy",
    badge: "Tenancy",
    icon: Building,
    description: "Formal request to landlord for refund of security deposit after vacating premises.",
    senderLabel: "Sender Name (Tenant)",
    recipientLabel: "Recipient Name (Landlord / Agent)",
    amountLabel: "Deposit Amount",
    addressLabel: "Rental Property Address",
    startDateLabel: "Date Vacated",
    endDateLabel: "Expected Return Date",
    refLabel: "Rental Agreement Details",
    deductionsLabel: "Deductions Communicated by Landlord",
    defaultIssue: "My rental security deposit has not been refunded after vacating the property in accordance with our rental terms.",
    defaultOutcome: "Request prompt return of the full security deposit and an itemized explanation with valid receipts for any proposed deductions.",
    example: {
      sender: "Example Tenant",
      recipient: "Example Landlord",
      amount: "20000",
      currency: "INR",
      location: "Tumakuru, Karnataka",
      issue: "My rental deposit has not been returned after vacating the property.",
      outcome: "Request return of the deposit and an explanation of any proposed deductions.",
      propertyAddress: "Flat 402, Green Residency, Tumakuru",
      vacatedDate: "2024-04-10",
      expectedReturnDate: "2024-04-25",
      rentalAgreementDetails: "Tenancy Agreement dated 1st June 2023 for 11 months",
      deductionsCommunicated: "Landlord verbally mentioned deductions for repainting without providing invoices.",
      additionalFacts: "Keys and vacant possession were handed over in good condition on the vacate date."
    }
  },
  {
    id: "landlord_repair_notice",
    name: "Tenant Notice for Urgent Property Repairs",
    category: "Tenancy",
    badge: "Repairs",
    icon: Wrench,
    description: "Notice to landlord or property manager to rectify urgent structural, electrical, or plumbing defects.",
    senderLabel: "Tenant Name",
    recipientLabel: "Landlord / Property Manager",
    amountLabel: "Estimated Repair Cost / Rent Withholding",
    addressLabel: "Rental Property Address",
    startDateLabel: "Date Defect Noticed",
    endDateLabel: "Rectification Deadline",
    refLabel: "Tenancy Lease Reference",
    deductionsLabel: "Prior Verbal / Written Notifications",
    defaultIssue: "Severe water leakage and plumbing failure rendering kitchen and bathroom uninhabitable.",
    defaultOutcome: "Demand urgent repair by certified plumber within 7 days, or tenant will repair and deduct costs from rent.",
    example: {
      sender: "Rahul Mehra",
      recipient: "Vikram Estates Property Management",
      amount: "12500",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Severe ceiling dampness and major drainage pipe leakage in master bathroom causing foul odor and health hazard.",
      outcome: "Demand deployment of licensed plumber within 5 days, failing which repair will be arranged independently and deducted from next month's rent.",
      propertyAddress: "Apartment 3B, Palm Grove Heights, HSR Layout, Bengaluru",
      vacatedDate: "2024-05-01",
      expectedReturnDate: "2024-05-15",
      rentalAgreementDetails: "Residential Lease Agreement dated 12 Oct 2023",
      deductionsCommunicated: "Maintenance manager notified via email on 2 May and 5 May with attached photos; no action taken.",
      additionalFacts: "Condition has worsened and electrical switchboard in bathroom is now compromised."
    }
  },
  {
    id: "consumer_complaint_notice",
    name: "Consumer Notice for Defective Product / Service",
    category: "Consumer & Banking",
    badge: "Consumer",
    icon: ShoppingBag,
    description: "Pre-litigation legal notice demanding refund or replacement for defective goods or deficient service.",
    senderLabel: "Consumer / Buyer Name",
    recipientLabel: "Seller / Merchant / Service Provider",
    amountLabel: "Price / Consideration Paid",
    addressLabel: "Store / Company Branch Address",
    startDateLabel: "Date of Purchase / Service",
    endDateLabel: "Demanded Resolution Deadline",
    refLabel: "Invoice / Order / Transaction Reference",
    deductionsLabel: "Prior Customer Support Communication",
    defaultIssue: "The product/service received was severely defective and unusable, despite multiple complaints to customer support.",
    defaultOutcome: "Demand immediate full refund of the purchase amount or replacement with a brand new unit within 15 days.",
    example: {
      sender: "Priya Sharma",
      recipient: "Apex Electronics Retail Pvt Ltd",
      amount: "45999",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Purchased LED Smart TV stopped working within 3 weeks of delivery. Screen display failed completely and authorized technicians refused to honor warranty.",
      outcome: "Demand full refund of purchase price of INR 45,999 or immediate replacement with a new sealed unit within 15 days.",
      propertyAddress: "Apex Megastore, 100 Feet Road, Indiranagar, Bengaluru",
      vacatedDate: "2024-03-15",
      expectedReturnDate: "2024-04-30",
      rentalAgreementDetails: "Tax Invoice #APX-BLR-8921 dated 15 March 2024",
      deductionsCommunicated: "Customer care ticket #TCK-99412 closed without resolution.",
      additionalFacts: "Warranty card with valid 2-year manufacturer warranty is preserved with original payment slips."
    }
  },
  {
    id: "unauthorized_transaction_dispute",
    name: "Bank Grievance Letter - Unauthorized Debit",
    category: "Consumer & Banking",
    badge: "Banking Fraud",
    icon: ShieldCheck,
    description: "Grievance letter to bank demanding refund of unauthorized fraudulent card/UPI transaction under zero-liability rules.",
    senderLabel: "Account Holder Name",
    recipientLabel: "Branch Manager / Nodal Grievance Officer",
    amountLabel: "Fraudulent Debit Amount",
    addressLabel: "Bank Branch / Home Branch Address",
    startDateLabel: "Timestamp of Unauthorized Transaction",
    endDateLabel: "Regulatory Resolution Deadline",
    refLabel: "Bank Account / Card / UPI Reference",
    deductionsLabel: "Card Blocking & Ticket History",
    defaultIssue: "Unauthorized fraudulent transaction debited from account without customer OTP generation or consent.",
    defaultOutcome: "Demand full reversal and shadow credit of disputed amount within mandated regulatory period.",
    example: {
      sender: "Deepak Nambiar",
      recipient: "State Bank of India, Koramangala Branch",
      amount: "34850",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Three consecutive unauthorized international e-commerce debits totaling INR 34,850 occurred on debit card while card was in customer's physical possession.",
      outcome: "Demand full refund and credit reversal of INR 34,850 under RBI zero-liability circular for unauthorized electronic transactions reported within 24 hours.",
      propertyAddress: "SBI Koramangala 4th Block Branch, Bengaluru",
      vacatedDate: "2024-04-18",
      expectedReturnDate: "2024-05-02",
      rentalAgreementDetails: "Savings A/c #30291823901 and Debit Card ending 4812",
      deductionsCommunicated: "Card was blocked immediately within 30 minutes via banking helpline. Grievance Ticket #BNK-88192.",
      additionalFacts: "National Cyber Crime Portal acknowledgment #CC-2024-9120 filed on same date."
    }
  },
  {
    id: "unpaid_dues_demand",
    name: "Demand Notice for Unpaid Dues / Debt Recovery",
    category: "Debt & Finance",
    badge: "Debt Recovery",
    icon: CreditCard,
    description: "Formal legal demand letter requesting prompt settlement of overdue loans, professional invoices, or business dues.",
    senderLabel: "Creditor / Claimant Name",
    recipientLabel: "Debtor / Client Name",
    amountLabel: "Total Overdue Amount",
    addressLabel: "Debtor Address / Office",
    startDateLabel: "Transaction / Loan Date",
    endDateLabel: "Demanded Payment Deadline",
    refLabel: "Agreement / Loan / Invoice Reference",
    deductionsLabel: "Prior Reminders / Excuses / Partial Payments",
    defaultIssue: "Outstanding payment has remained overdue despite repeated verbal and written reminders.",
    defaultOutcome: "Demand immediate clearance of the entire outstanding balance into designated account within 15 days.",
    example: {
      sender: "Ramesh Verma",
      recipient: "Kiran Enterprises",
      amount: "75000",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Professional freelance consulting and development services rendered as per agreed statement of work. Payment remains unpaid 60 days past invoice due date.",
      outcome: "Demand immediate wire transfer of INR 75,000 within 15 calendar days to avoid civil recovery proceedings.",
      propertyAddress: "Plot 12, Industrial Area, Whitefield, Bengaluru",
      vacatedDate: "2024-01-20",
      expectedReturnDate: "2024-05-10",
      rentalAgreementDetails: "Service Contract #SVC-2024-04 and Invoice #INV-108",
      deductionsCommunicated: "Client acknowledged debt over WhatsApp on 10 Feb but failed to execute promised bank transfer.",
      additionalFacts: "All deliverables were completed, signed off, and deployed to production."
    }
  },
  {
    id: "cheque_bounce_notice",
    name: "Statutory Demand Notice for Cheque Dishonour",
    category: "Debt & Finance",
    badge: "Cheque Bounce",
    icon: AlertTriangle,
    description: "Statutory 15-day demand notice under Section 138 Negotiable Instruments provisions following dishonour of cheque.",
    senderLabel: "Payee / Complainant Name",
    recipientLabel: "Drawer / Accused Name",
    amountLabel: "Cheque Face Value Amount",
    addressLabel: "Drawer Residential / Office Address",
    startDateLabel: "Date of Cheque Issuance",
    endDateLabel: "15-Day Statutory Payment Deadline",
    refLabel: "Cheque Number, Bank & Return Memo Date",
    deductionsLabel: "Bank Return Memo Reason (e.g. Insufficient Funds)",
    defaultIssue: "Cheque presented for clearance was returned dishonoured by bank with remark 'Funds Insufficient'.",
    defaultOutcome: "Demand unconditional payment of full cheque amount within 15 days, failing which criminal complaint will be filed.",
    example: {
      sender: "Sunil Kumar",
      recipient: "M/s Horizon Traders (Prop. Rajesh Gupta)",
      amount: "150000",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Cheque issued towards discharge of legally enforceable commercial debt was presented and dishonoured by bank due to insufficient funds.",
      outcome: "Demand payment of INR 1,50,000 within 15 days of notice receipt, failing which proceedings under Section 138 NI Act and Section 420 IPC will be instituted.",
      propertyAddress: "Shop 14, Commercial Complex, Gandhi Nagar, Bengaluru",
      vacatedDate: "2024-04-05",
      expectedReturnDate: "2024-04-20",
      rentalAgreementDetails: "Cheque No. 491021 dated 05/04/2024 drawn on HDFC Bank",
      deductionsCommunicated: "Bank Memo received on 08/04/2024 stating 'Funds Insufficient'.",
      additionalFacts: "Legally enforceable debt evidenced by stamped promissory note and signed delivery receipts."
    }
  },
  {
    id: "promissory_note_demand",
    name: "Demand Notice for Repayment under Promissory Note",
    category: "Debt & Finance",
    badge: "Promissory Note",
    icon: Scale,
    description: "Formal legal demand to borrower for repayment of principal sum and agreed interest under executed Promissory Note.",
    senderLabel: "Lender / Promisee Name",
    recipientLabel: "Borrower / Promisor Name",
    amountLabel: "Total Principal & Accrued Interest Due",
    addressLabel: "Borrower Residence Address",
    startDateLabel: "Date Promissory Note Executed",
    endDateLabel: "Final Repayment Deadline",
    refLabel: "Promissory Note Date & Reference",
    deductionsLabel: "Agreed Interest Rate & Partial Payments",
    defaultIssue: "Borrower has failed to repay agreed personal loan amount despite maturity and demand.",
    defaultOutcome: "Demand full clearance of principal and accrued interest within 15 days to avoid civil recovery suit.",
    example: {
      sender: "Suresh Hegde",
      recipient: "Mahesh Patil",
      amount: "200000",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Borrower executed on-demand promissory note for friendly loan of INR 2,00,000 but failed to repay upon maturity despite multiple reminders.",
      outcome: "Demand full settlement of INR 2,00,000 along with agreed interest within 15 days to avoid filing a Summary Suit for recovery.",
      propertyAddress: "House #54, 3rd Cross, Malleshwaram, Bengaluru",
      vacatedDate: "2023-06-15",
      expectedReturnDate: "2024-05-15",
      rentalAgreementDetails: "Promissory Note executed on 15/06/2023 with revenue stamp",
      deductionsCommunicated: "Borrower made a single partial payment of INR 20,000 in Dec 2023 and defaulted thereafter.",
      additionalFacts: "Original promissory note witnessed by two independent signatories."
    }
  },
  {
    id: "employment_settlement_request",
    name: "Request for FnF Settlement & Relieving Documents",
    category: "Employment",
    badge: "Employment",
    icon: Briefcase,
    description: "Formal employee letter requesting release of pending salary dues, PF/gratuity, and relieving certificate.",
    senderLabel: "Employee Name",
    recipientLabel: "Employer / HR Department Head",
    amountLabel: "Pending Salary & Dues Claimed",
    addressLabel: "Company / Corporate Office Address",
    startDateLabel: "Last Working Day (LWD)",
    endDateLabel: "Expected Clearance Date",
    refLabel: "Employee ID & Designation",
    deductionsLabel: "Asset Clearance & NOC Details",
    defaultIssue: "Full and Final settlement and official relieving letter have not been disbursed following successful completion of notice period.",
    defaultOutcome: "Request expedited transfer of pending FnF dues and release of Relieving and Experience Certificate.",
    example: {
      sender: "Ananya Desai",
      recipient: "TechVision Solutions LLP",
      amount: "68000",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Resigned on 15 Jan 2024 and completed 60-day notice period. Full and final settlement and relieving letter have not been issued despite 45 days having elapsed since LWD.",
      outcome: "Request prompt clearance of unpaid salary and encashment of INR 68,000 along with Relieving Letter.",
      propertyAddress: "TechVision Tower, Outer Ring Road, Bellandur, Bengaluru",
      vacatedDate: "2024-03-15",
      expectedReturnDate: "2024-05-05",
      rentalAgreementDetails: "Emp ID: TV-4829, Senior QA Engineer",
      deductionsCommunicated: "All IT assets, access cards, and handover documentations were submitted and signed off on 15 March.",
      additionalFacts: "Exit interview completed and approved by HR Manager."
    }
  },
  {
    id: "service_termination_notice",
    name: "Notice of Contract Termination for Material Breach",
    category: "Contracts & IP",
    badge: "Contracts",
    icon: Ban,
    description: "Formal notice terminating a service contract or vendor agreement for persistent breach, demanding unspent advance refund.",
    senderLabel: "Client / Contracting Principal Name",
    recipientLabel: "Vendor / Contractor / Agency",
    amountLabel: "Claimed Advance Refund / Damages",
    addressLabel: "Vendor Corporate Office Address",
    startDateLabel: "Contract Commencement Date",
    endDateLabel: "Effective Termination Date",
    refLabel: "Contract / Master Services Agreement Ref",
    deductionsLabel: "Notice Period / Cure Period Expiry",
    defaultIssue: "Contractor persistently failed to deliver contracted software milestones despite formal cure notice.",
    defaultOutcome: "Formal termination of agreement with demand for refund of unutilized advance of INR 1,20,000.",
    example: {
      sender: "Zenith Retail Solutions Pvt Ltd",
      recipient: "PixelCraft Digital Agency",
      amount: "120000",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Agency failed to deliver Phase-2 e-commerce platform deliverables for over 90 days, failing to cure default within agreed 30-day cure period.",
      outcome: "Immediate termination of Master Services Agreement and demand for refund of unearned milestone advance within 14 days.",
      propertyAddress: "4th Floor, Salarpuria Cybertech, Electronic City, Bengaluru",
      vacatedDate: "2023-11-10",
      expectedReturnDate: "2024-05-10",
      rentalAgreementDetails: "MSA Agreement #ZRS-PCD-2023-01",
      deductionsCommunicated: "Formal cure notice issued on 01 March 2024 without remediation.",
      additionalFacts: "Agency must immediately hand over source code repository access and documentation."
    }
  },
  {
    id: "nda_breach_cease_desist",
    name: "Cease & Desist Notice - Confidentiality / NDA Breach",
    category: "Contracts & IP",
    badge: "Cease & Desist",
    icon: FileCheck2,
    description: "Cease and desist demand to ex-employee, partner, or third party misusing proprietary trade secrets in breach of NDA.",
    senderLabel: "Disclosing Party / Company Name",
    recipientLabel: "Breaching Party / Former Employee / Competitor",
    amountLabel: "Estimated Commercial Loss / Liquidated Damages",
    addressLabel: "Recipient Residential / Office Address",
    startDateLabel: "NDA Execution Date",
    endDateLabel: "Cease & Desist Compliance Deadline",
    refLabel: "Non-Disclosure Agreement Reference",
    deductionsLabel: "Prior Written Cautionary Warnings",
    defaultIssue: "Former associate disclosed confidential software architectures and client lists to an unauthorized third-party competitor.",
    defaultOutcome: "Demand immediate cessation of trade secret misuse, permanent data destruction, and written compliance undertaking.",
    example: {
      sender: "BioMed Analytics Private Limited",
      recipient: "Dr. Alok Nath",
      amount: "500000",
      currency: "INR",
      location: "Bengaluru, Karnataka",
      issue: "Former research lead retained and transmitted confidential clinical trial datasets and algorithms in direct violation of strict NDA covenants.",
      outcome: "Demand immediate cessation of data use, destruction of all digital copies, payment of liquidated damages, and written confirmation within 7 days.",
      propertyAddress: "Villa 18, Lakeview Enclave, Sarjapur Road, Bengaluru",
      vacatedDate: "2023-08-01",
      expectedReturnDate: "2024-05-08",
      rentalAgreementDetails: "NDA & Proprietary Rights Agreement dated 01/08/2023",
      deductionsCommunicated: "Security audit uncovered unauthorized USB downloads on last week of employment.",
      additionalFacts: "Suit for injunction and commercial damages will be filed in High Court upon failure to comply."
    }
  }
];

const CATEGORIES = [
  "All",
  "Tenancy",
  "Consumer & Banking",
  "Debt & Finance",
  "Employment",
  "Contracts & IP"
];

const CURRENCIES = [
  { code: "INR", label: "INR (₹) - Indian Rupee" },
  { code: "USD", label: "USD ($) - US Dollar" },
  { code: "EUR", label: "EUR (€) - Euro" },
  { code: "GBP", label: "GBP (£) - British Pound" },
  { code: "CAD", label: "CAD ($) - Canadian Dollar" },
  { code: "AUD", label: "AUD ($) - Australian Dollar" },
  { code: "SGD", label: "SGD ($) - Singapore Dollar" },
  { code: "AED", label: "AED (د.إ) - UAE Dirham" }
];

export default function DocGenerator() {
  const { language: globalLanguage, setLanguage: setGlobalLanguage, t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedTemplateId, setSelectedTemplateId] = useState("rental_deposit_request");

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === "All") return TEMPLATES;
    return TEMPLATES.filter(t => t.category === selectedCategory);
  }, [selectedCategory]);

  const activeTemplate = useMemo(() => {
    return TEMPLATES.find(t => t.id === selectedTemplateId) || TEMPLATES[0];
  }, [selectedTemplateId]);

  const [formData, setFormData] = useState({
    template: "rental_deposit_request",
    language: globalLanguage || "en-IN",
    sender: "",
    recipient: "",
    amount: "",
    currency: "INR",
    location: "",
    issue: TEMPLATES[0].defaultIssue,
    outcome: TEMPLATES[0].defaultOutcome,
    propertyAddress: "",
    vacatedDate: "",
    expectedReturnDate: "",
    rentalAgreementDetails: "",
    deductionsCommunicated: "",
    additionalFacts: "",
    caseId: ""
  });

  const [cases, setCases] = useState([]);
  const [loadingCases, setLoadingCases] = useState(false);

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // Output draft state
  const [draft, setDraft] = useState(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedContent, setEditedContent] = useState("");
  const [isEdited, setIsEdited] = useState(false);

  // Export & save states
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");
  const [copied, setCopied] = useState(false);
  const [voiceLanguage, setVoiceLanguage] = useState(globalLanguage || "en-IN");

  useEffect(() => {
    if (globalLanguage) {
      setVoiceLanguage(globalLanguage);
      setFormData(prev => ({ ...prev, language: globalLanguage }));
    }
  }, [globalLanguage]);

  // Load user cases for optional case-linking
  useEffect(() => {
    async function loadCases() {
      try {
        setLoadingCases(true);
        const { data } = await api.get("/cases");
        setCases(Array.isArray(data) ? data : []);
      } catch {
        setCases([]);
      } finally {
        setLoadingCases(false);
      }
    }
    loadCases();
  }, []);

  function handleTemplateSelect(tmplId) {
    const tmpl = TEMPLATES.find(t => t.id === tmplId);
    if (!tmpl) return;

    setSelectedTemplateId(tmplId);
    setFormData(prev => ({
      ...prev,
      template: tmplId,
      issue: tmpl.defaultIssue,
      outcome: tmpl.defaultOutcome
    }));
    setFieldErrors({});
    setGenError("");
  }

  function handleInputChange(field, value) {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  }

  function loadExampleFixture() {
    const ex = activeTemplate.example;
    setFormData({
      template: activeTemplate.id,
      language: "en",
      sender: ex.sender,
      recipient: ex.recipient,
      amount: ex.amount,
      currency: ex.currency,
      location: ex.location,
      issue: ex.issue,
      outcome: ex.outcome,
      propertyAddress: ex.propertyAddress,
      vacatedDate: ex.vacatedDate,
      expectedReturnDate: ex.expectedReturnDate,
      rentalAgreementDetails: ex.rentalAgreementDetails,
      deductionsCommunicated: ex.deductionsCommunicated,
      additionalFacts: ex.additionalFacts,
      caseId: ""
    });
    setFieldErrors({});
    setGenError("");
  }

  function validateForm() {
    const errors = {};
    if (!formData.sender.trim()) errors.sender = `${activeTemplate.senderLabel} is required`;
    if (!formData.recipient.trim()) errors.recipient = `${activeTemplate.recipientLabel} is required`;
    if (!formData.amount || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      errors.amount = "Valid positive amount is required";
    }
    if (!formData.currency) errors.currency = "Currency is required";
    if (!formData.location.trim()) errors.location = "Location is required";
    if (!formData.issue.trim() || formData.issue.trim().length < 5) {
      errors.issue = "Issue description must be at least 5 characters";
    }
    if (!formData.outcome.trim() || formData.outcome.trim().length < 5) {
      errors.outcome = "Requested outcome must be at least 5 characters";
    }
    if (formData.vacatedDate) {
      const today = new Date().toISOString().slice(0, 10);
      if (formData.vacatedDate > today) {
        errors.vacatedDate = "Date cannot be in the future";
      }
    }
    if (formData.vacatedDate && formData.expectedReturnDate) {
      if (formData.expectedReturnDate < formData.vacatedDate) {
        errors.expectedReturnDate = "Resolution date cannot precede start date";
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleGenerate(e) {
    if (e) e.preventDefault();
    if (generating) return;

    if (!validateForm()) {
      setGenError("Please correct the highlighted fields before generating.");
      return;
    }

    if (draft && isEdited) {
      const confirmDiscard = window.confirm(
        "You have edited the current draft. Generating a new draft will replace your edits. Do you want to continue?"
      );
      if (!confirmDiscard) return;
    }

    try {
      setGenerating(true);
      setGenError("");
      setSaveSuccess("");

      const payload = {
        template: activeTemplate.id,
        language: formData.language || "en",
        sender: formData.sender.trim(),
        recipient: formData.recipient.trim(),
        amount: Number(formData.amount),
        currency: formData.currency,
        location: formData.location.trim(),
        issue: formData.issue.trim(),
        outcome: formData.outcome.trim(),
        propertyAddress: formData.propertyAddress.trim() || undefined,
        vacatedDate: formData.vacatedDate || undefined,
        expectedReturnDate: formData.expectedReturnDate || undefined,
        rentalAgreementDetails: formData.rentalAgreementDetails.trim() || undefined,
        deductionsCommunicated: formData.deductionsCommunicated.trim() || undefined,
        additionalFacts: formData.additionalFacts.trim() || undefined,
        caseId: formData.caseId || undefined
      };

      const { data } = await api.post("/generator/draft", payload);

      setDraft(data);
      setEditedTitle(data.title || activeTemplate.name);
      setEditedContent(data.content || "");
      setIsEdited(false);
    } catch (err) {
      console.error("Draft generation failed:", err);
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && typeof serverErrors === "object") {
        setFieldErrors(serverErrors);
        setGenError("Server validation failed. Please check the marked fields.");
      } else {
        setGenError(
          err.response?.data?.message ||
          "Failed to generate draft. Please ensure the AI service is running."
        );
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleExportDocx() {
    if (!editedContent.trim() || exporting) return;

    try {
      setExporting(true);
      setGenError("");

      const response = await api.post(
        "/generator/export-docx",
        {
          title: editedTitle,
          content: editedContent
        },
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeFilename = `${(editedTitle || "Legal_Draft").replace(/[^a-zA-Z0-9_-]/g, "_")}.docx`;
      a.download = safeFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export DOCX failed:", err);
      setGenError("Failed to export DOCX file. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  async function handleSaveToDocuments() {
    if (!editedContent.trim() || saving) return;

    try {
      setSaving(true);
      setGenError("");
      setSaveSuccess("");

      const { data } = await api.post("/generator/save", {
        title: editedTitle,
        content: editedContent,
        caseId: formData.caseId || null
      });

      setSaveSuccess(
        `Document "${data.name}" has been saved to your LegalEase documents!`
      );
    } catch (err) {
      console.error("Save to documents failed:", err);
      setGenError(err.response?.data?.message || "Failed to save document.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    if (!editedContent) return;
    try {
      await navigator.clipboard.writeText(editedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  const categoryLabels = {
    All: t("generator.category.all"),
    Tenancy: t("generator.category.tenancy"),
    "Consumer & Banking": t("generator.category.consumer"),
    "Debt & Finance": t("generator.category.debt"),
    Employment: t("generator.category.employment"),
    "Contracts & IP": t("generator.category.contracts")
  };

  return (
    <>
      <PageHeader
        eyebrow={t("generator.eyebrow")}
        title={t("generator.title")}
        description={t("generator.description")}
        action={
          <button className="btn secondary" onClick={loadExampleFixture} type="button">
            <Sparkles size={16} /> {t("generator.loadExample")}
          </button>
        }
      />

      {/* Category Filter Pills */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
        {CATEGORIES.map(cat => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={isActive ? "btn primary" : "btn secondary"}
              style={{
                padding: "6px 14px",
                fontSize: "12px",
                borderRadius: "20px"
              }}
            >
              {categoryLabels[cat] || cat}
            </button>
          );
        })}
      </div>

      {/* Template Selection Cards */}
      <div style={{ marginBottom: "24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "12px" }}>
          {filteredTemplates.map(t => {
            const isSelected = t.id === selectedTemplateId;
            const IconComponent = t.icon;
            return (
              <div
                key={t.id}
                onClick={() => handleTemplateSelect(t.id)}
                style={{
                  background: isSelected ? "#fff" : "#fafbfc",
                  border: isSelected ? "2px solid var(--brand)" : "1px solid var(--line)",
                  borderRadius: "12px",
                  padding: "16px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: isSelected ? "0 4px 14px rgba(38, 60, 120, 0.12)" : "none",
                  position: "relative"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <div style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "8px",
                    background: isSelected ? "var(--brand)" : "#edf1fb",
                    color: isSelected ? "#fff" : "var(--brand)",
                    display: "grid",
                    placeItems: "center"
                  }}>
                    <IconComponent size={16} />
                  </div>
                  <span
                    className="badge"
                    style={{
                      background: isSelected ? "#edf1fb" : "#f0f2f6",
                      color: isSelected ? "var(--brand)" : "var(--muted)",
                      fontSize: "10px"
                    }}
                  >
                    {t.badge}
                  </span>
                </div>
                <h3 style={{ fontSize: "14px", margin: "4px 0", fontWeight: "700", color: isSelected ? "var(--brand)" : "var(--ink)" }}>
                  {t.name}
                </h3>
                <p style={{ fontSize: "12px", color: "var(--muted)", margin: "0", lineHeight: "1.4" }}>
                  {t.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

    
      {/* {<div className="notice warning" style={{ marginBottom: "22px" }}>
        <ShieldAlert size={20} style={{ flexShrink: 0 }} /> */}
        {/* <div>
          <b>Important Legal Disclaimer:</b> This generator produces formal drafts for informational
          and review purposes. It does not replace independent legal advice or guarantee recovery of funds.
          Carefully review and verify all names, dates, amounts, and references before sending.
        </div>
      </div> */}

      {genError && (
        <div className="error-box" style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
          <AlertCircle size={18} />
          <span>{genError}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="success-note" style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
          <CheckCircle2 size={18} />
          <span>{saveSuccess}</span>
          <Link to="/app/documents" style={{ marginLeft: "auto", textDecoration: "underline", fontWeight: "600" }}>
            View in Documents →
          </Link>
        </div>
      )}

      <div className="generator-layout" style={{ display: "grid", gridTemplateColumns: draft ? "1fr 1fr" : "1fr", gap: "24px" }}>
        {/* =========================================
            FORM PANEL
            ========================================= */}
        <section className="panel" style={{ padding: "26px" }}>
          <div className="panel-title" style={{ marginBottom: "18px" }}>
            <div>
              <h2 style={{ fontSize: "20px" }}>{activeTemplate.name}</h2>
              <small className="muted">Fill in the structured facts for this {activeTemplate.badge.toLowerCase()} document</small>
            </div>
            <span className="badge" style={{ background: "#edf1fb", color: "var(--brand)" }}>
              Step 1: Input Facts
            </span>
          </div>

          <form onSubmit={handleGenerate}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              {/* Sender */}
              <label>
                {activeTemplate.senderLabel} *
                <input
                  type="text"
                  placeholder="e.g. Full Name / Claimant"
                  value={formData.sender}
                  onChange={e => handleInputChange("sender", e.target.value)}
                  disabled={generating}
                  className={fieldErrors.sender ? "input-error" : ""}
                />
                {fieldErrors.sender && <span className="error-text">{fieldErrors.sender}</span>}
              </label>

              {/* Recipient */}
              <label>
                {activeTemplate.recipientLabel} *
                <input
                  type="text"
                  placeholder="e.g. Counterparty / Entity Name"
                  value={formData.recipient}
                  onChange={e => handleInputChange("recipient", e.target.value)}
                  disabled={generating}
                  className={fieldErrors.recipient ? "input-error" : ""}
                />
                {fieldErrors.recipient && <span className="error-text">{fieldErrors.recipient}</span>}
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "14px" }}>
              {/* Currency */}
              <label>
                {t("generator.currency")} *
                <select
                  value={formData.currency}
                  onChange={e => handleInputChange("currency", e.target.value)}
                  disabled={generating}
                  className={fieldErrors.currency ? "input-error" : ""}
                >
                  {CURRENCIES.map(c => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
                {fieldErrors.currency && <span className="error-text">{fieldErrors.currency}</span>}
              </label>

              {/* Amount */}
              <label>
                {activeTemplate.amountLabel || t("generator.amount")} *
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="e.g. 25000"
                  value={formData.amount}
                  onChange={e => handleInputChange("amount", e.target.value)}
                  disabled={generating}
                  className={fieldErrors.amount ? "input-error" : ""}
                />
                {fieldErrors.amount && <span className="error-text">{fieldErrors.amount}</span>}
              </label>
            </div>

            {/* Location */}
            <label>
              {t("generator.location")} *
              <input
                type="text"
                placeholder="e.g. Bengaluru, Karnataka"
                value={formData.location}
                onChange={e => handleInputChange("location", e.target.value)}
                disabled={generating}
                className={fieldErrors.location ? "input-error" : ""}
              />
              {fieldErrors.location && <span className="error-text">{fieldErrors.location}</span>}
            </label>

            {/* Address */}
            <label>
              {activeTemplate.addressLabel} ({t("common.optional")})
              <input
                type="text"
                placeholder="Address or location details..."
                value={formData.propertyAddress}
                onChange={e => handleInputChange("propertyAddress", e.target.value)}
                disabled={generating}
              />
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              {/* Start Date */}
              <label>
                {activeTemplate.startDateLabel} ({t("common.optional")})
                <input
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={formData.vacatedDate}
                  onChange={e => handleInputChange("vacatedDate", e.target.value)}
                  disabled={generating}
                  className={fieldErrors.vacatedDate ? "input-error" : ""}
                />
                {fieldErrors.vacatedDate && <span className="error-text">{fieldErrors.vacatedDate}</span>}
              </label>

              {/* Expected Date */}
              <label>
                {activeTemplate.endDateLabel} ({t("common.optional")})
                <input
                  type="date"
                  value={formData.expectedReturnDate}
                  onChange={e => handleInputChange("expectedReturnDate", e.target.value)}
                  disabled={generating}
                  className={fieldErrors.expectedReturnDate ? "input-error" : ""}
                />
                {fieldErrors.expectedReturnDate && <span className="error-text">{fieldErrors.expectedReturnDate}</span>}
              </label>
            </div>

            {/* Agreement / Invoice / Contract Reference */}
            <label>
              {activeTemplate.refLabel} ({t("common.optional")})
              <input
                type="text"
                placeholder="Reference details, transaction ID, contract, or invoice..."
                value={formData.rentalAgreementDetails}
                onChange={e => handleInputChange("rentalAgreementDetails", e.target.value)}
                disabled={generating}
              />
            </label>

            {/* Issue Description */}
            <MultilingualVoiceInput
              id="generator-issue"
              label={t("generator.issue")}
              required
              rows={3}
              placeholder="Describe the background, breach, default, or defect (type or dictate)..."
              value={formData.issue}
              onChange={val => handleInputChange("issue", val)}
              language={voiceLanguage}
              onLanguageChange={(nextLanguage) => { setVoiceLanguage(nextLanguage); setGlobalLanguage(nextLanguage); }}
              disabled={generating}
              error={fieldErrors.issue}
              showMic
              showSpeak
            />

            {/* Deductions / Replies / Communication */}
            <label>
              {activeTemplate.deductionsLabel} ({t("common.optional")})
              <textarea
                rows={2}
                placeholder="Prior discussions, responses, or deduction details..."
                value={formData.deductionsCommunicated}
                onChange={e => handleInputChange("deductionsCommunicated", e.target.value)}
                disabled={generating}
              />
            </label>

            {/* Requested Outcome */}
            <MultilingualVoiceInput
              id="generator-outcome"
              label={t("generator.outcome")}
              required
              rows={2}
              placeholder="Specific remedy sought (e.g. refund, replacement, settlement deadline)..."
              value={formData.outcome}
              onChange={val => handleInputChange("outcome", val)}
              language={voiceLanguage}
              onLanguageChange={(nextLanguage) => { setVoiceLanguage(nextLanguage); setGlobalLanguage(nextLanguage); }}
              disabled={generating}
              error={fieldErrors.outcome}
              showMic
              showSpeak
            />

            {/* Additional Facts */}
            <label>
              {t("generator.additionalFacts")} ({t("common.optional")})
              <textarea
                rows={2}
                placeholder="Supporting proof, transaction receipts, messages, or witnesses..."
                value={formData.additionalFacts}
                onChange={e => handleInputChange("additionalFacts", e.target.value)}
                disabled={generating}
              />
            </label>

            {/* Link to Case */}
            <label>
              {t("generator.linkCase")} ({t("common.optional")})
              <select
                value={formData.caseId}
                onChange={e => handleInputChange("caseId", e.target.value)}
                disabled={generating || loadingCases}
              >
                <option value="">{t("generator.noLinkedCase")}</option>
                {cases.map(c => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="btn primary big"
              style={{ width: "100%", marginTop: "10px" }}
              disabled={generating}
            >
              {generating ? (
                <>
                  <RefreshCw size={18} className="spin" /> {t("generator.generating")}
                </>
              ) : (
                <>
                  <Sparkles size={18} /> {t("generator.generateBtn")}
                </>
              )}
            </button>
          </form>
        </section>

        {/* =========================================
            EDITOR & PREVIEW PANEL
            ========================================= */}
        {draft && (
          <section className="panel" style={{ padding: "26px", display: "flex", flexDirection: "column" }}>
            <div className="panel-title" style={{ marginBottom: "16px" }}>
              <div>
                <h2 style={{ fontSize: "20px" }}>{t("generator.reviewTitle")}</h2>
                <small className="muted">
                  {isEdited ? t("generator.editedHint") : t("generator.originalHint")}
                </small>
              </div>
              <span className="badge status IN_PROGRESS">
                {draft.status || "DRAFT"}
              </span>
            </div>

            {/* Placeholders check */}
            {draft.placeholders && draft.placeholders.length > 0 && (
              <div
                style={{
                  background: "#f0f3fa",
                  borderRadius: "10px",
                  padding: "12px 14px",
                  marginBottom: "16px",
                  fontSize: "12px"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: "600", marginBottom: "6px", color: "var(--brand)" }}>
                  <Info size={15} />
                  <span>{t("generator.placeholders")}</span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {draft.placeholders.map((p, idx) => (
                    <span
                      key={idx}
                      style={{
                        background: "#fff",
                        border: "1px solid var(--line)",
                        borderRadius: "6px",
                        padding: "3px 8px",
                        fontFamily: "monospace",
                        color: "var(--brand2)"
                      }}
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Warnings list */}
            {draft.warnings && draft.warnings.length > 0 && (
              <div style={{ marginBottom: "14px" }}>
                <b style={{ display: "block", marginBottom: "4px", fontSize: "12px", color: "var(--brand)" }}>
                  {t("generator.warnings")}
                </b>
                {draft.warnings.map((w, idx) => (
                  <div key={idx} style={{ display: "flex", gap: "8px", fontSize: "12px", color: "var(--muted)", marginBottom: "4px" }}>
                    <span>•</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Document Title input */}
            <label style={{ marginBottom: "12px" }}>
              {t("generator.docTitle")}
              <input
                type="text"
                value={editedTitle}
                onChange={e => {
                  setEditedTitle(e.target.value);
                  setIsEdited(true);
                }}
                disabled={exporting || saving}
                style={{ fontWeight: "600" }}
              />
            </label>

            {/* Document Content Textarea */}
            <label style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              {t("generator.docContent")}
              <textarea
                style={{
                  flex: 1,
                  minHeight: "420px",
                  fontFamily: "inherit",
                  fontSize: "13.5px",
                  lineHeight: "1.7",
                  whiteSpace: "pre-wrap",
                  padding: "16px",
                  borderRadius: "10px"
                }}
                value={editedContent}
                onChange={e => {
                  setEditedContent(e.target.value);
                  setIsEdited(true);
                }}
                disabled={exporting || saving}
              />
            </label>

            {/* Action Buttons */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "18px", paddingTop: "14px", borderTop: "1px solid var(--line)" }}>
              <button
                className="btn primary"
                onClick={handleExportDocx}
                disabled={exporting || saving || !editedContent.trim()}
                title="Download formatted Microsoft Word (.docx) file"
              >
                {exporting ? <RefreshCw size={16} className="spin" /> : <Download size={16} />}
                {exporting ? t("generator.exportingDocx") : t("generator.exportDocx")}
              </button>

              <button
                className="btn secondary"
                onClick={handleSaveToDocuments}
                disabled={saving || exporting || !editedContent.trim()}
                title="Save into your LegalEase Documents library"
              >
                {saving ? <RefreshCw size={16} className="spin" /> : <Save size={16} />}
                {saving ? t("generator.savingDoc") : t("generator.saveDoc")}
              </button>

              <button
                className="btn ghost"
                onClick={handleCopy}
                disabled={!editedContent.trim()}
                title="Copy text to clipboard"
              >
                {copied ? <Check size={16} color="green" /> : <Copy size={16} />}
                {copied ? t("ai.copied") : t("ai.copy")}
              </button>

              <button
                className="btn ghost"
                onClick={() => {
                  if (window.confirm("Reset draft content back to the original AI generated text?")) {
                    setEditedContent(draft.content);
                    setEditedTitle(draft.title);
                    setIsEdited(false);
                  }
                }}
                disabled={!isEdited}
                style={{ marginLeft: "auto" }}
                title="Reset edits to original draft"
              >
                <RotateCcw size={15} /> {t("common.cancel")}
              </button>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
