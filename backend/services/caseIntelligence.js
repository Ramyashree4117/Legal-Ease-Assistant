const RULES = [
  { type: "Cyber Crime", terms: ["cyber", "hacked", "hack", "phishing", "online fraud", "upi", "unauthorized transaction", "sim swap", "otp", "stolen phone", "phone stolen", "mobile stolen", "identity theft", "social media", "blackmail"] },
  { type: "Employment", terms: ["salary", "wages", "employer", "employee", "termination", "workplace", "harassment at work", "pf", "gratuity", "unpaid", "job"] },
  { type: "Property / Rental", terms: ["landlord", "tenant", "rent", "rental", "eviction", "property", "ownership", "boundary", "inheritance", "house", "flat", "lease"] },
  { type: "Family", terms: ["divorce", "maintenance", "custody", "marriage", "domestic violence", "child support", "alimony", "family"] },
  { type: "Consumer", terms: ["consumer", "defective", "refund", "warranty", "e-commerce", "seller", "service provider", "product", "compensation"] },
  { type: "Criminal", terms: ["police", "fir", "assault", "theft", "robbery", "threat", "murder", "fraud", "criminal", "stolen", "cheating"] },
  { type: "Civil", terms: ["contract", "agreement", "breach", "damages", "dispute", "recovery", "money owed", "debt", "injunction"] }
];

export function classifyCase(title = "", description = "") {
  const text = `${title} ${description}`.toLowerCase();
  const ranked = RULES.map(rule => ({
    type: rule.type,
    matches: rule.terms.filter(term => text.includes(term)).length
  })).sort((a, b) => b.matches - a.matches);
  const best = ranked[0];
  if (!best || best.matches === 0) return { caseType: "General", confidence: 0.35, method: "keyword-fallback" };
  const confidence = Math.min(0.96, 0.55 + best.matches * 0.12);
  return { caseType: best.type, confidence: Number(confidence.toFixed(2)), method: "keyword-classification" };
}

const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function scoreLawyer(profile, user, caseData) {
  const target = normalize(caseData.caseType);
  const aliases = {
    "cyber crime": ["cyber", "cyber crime", "information technology", "it law"],
    "employment": ["employment", "labour", "labor", "industrial relations"],
    "property rental": ["property", "real estate", "rental", "landlord tenant"],
    "family": ["family", "matrimonial", "divorce"],
    "consumer": ["consumer", "consumer protection"],
    "criminal": ["criminal", "crime"],
    "civil": ["civil", "civil litigation"]
  };
  const specializations = (profile.specialization || []).map(normalize);
  const targetTerms = aliases[target] || [target];
  const specializationMatch = specializations.some(s => s && targetTerms.some(term => s.includes(term) || term.includes(s)));
  const caseLocation = normalize(caseData.location);
  const lawyerLocation = normalize(profile.location || user.location);
  const locationMatch = !!caseLocation && !!lawyerLocation && (caseLocation.includes(lawyerLocation) || lawyerLocation.includes(caseLocation));
  const experience = Math.min(Number(profile.experience) || 0, 25) / 25;
  const rating = Math.max(0, Math.min(5, Number(profile.rating) || 0)) / 5;
  const score = (specializationMatch ? 55 : 0) + (locationMatch ? 20 : 0) + experience * 15 + rating * 10;
  return { score: Math.round(score), specializationMatch, locationMatch };
}
