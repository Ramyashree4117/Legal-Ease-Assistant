# LegalEase

LegalEase is a multi-page MERN + FastAPI legal assistance platform for a demo environment. It separates citizen and lawyer workflows and keeps private case documents behind authenticated API endpoints.

## Live deployment

[Open LegalEase](https://legal-ease-assistant.vercel.app/)

## Current features

### Citizen
- Dashboard
- Create and track cases with automatic case-type detection from the issue description (manual override is available)
- Receive ranked lawyer recommendations immediately after creating a case, based on specialization, location, experience and profile rating
- Reopen recommendations for any unassigned case and send a request to a verified lawyer
- Search **verified lawyers** by name/email, specialization and location
- View lawyer ratings based on completed-case client reviews, including average score and review count
- Submit or update one review per resolved/closed case, with a 1–5 star rating and optional written feedback
- Upload personal or case-linked PDF/DOCX/TXT documents
- Securely download documents
- Ask the AI legal-information assistant
- AI document summaries
- View hearings, notifications and case-linked messages
- Profile management

### Lawyer
- Dashboard focused on casework
- Assigned cases and status timeline
- Accept/reject case requests
- Client list showing the registered phone number, email and location for citizens on the lawyer's assigned cases (phone numbers are clickable on supported devices)
- Case-linked document access
- Secure document download and AI document summaries
- Schedule and manage hearings
- Notifications and case-linked messages
- Profile management

The AI Assistant and lawyer-discovery pages are intentionally **citizen-only**. A lawyer cannot access them through the UI or protected routes.

## Admin audit privacy and lawyer client contact details

The administrator audit/security view does not display, export, or collect IP addresses. New audit records store the administrator, action, target and event details without an IP address. Existing historical audit documents may still contain a legacy `ipAddress` field in MongoDB, but the application no longer returns or displays that field.

Lawyers can see a client's registered phone number on the Clients page only when that citizen is associated with one of the lawyer's assigned cases. The authenticated `/api/cases` endpoint is scoped to the signed-in user's own cases, so the change does not provide a general directory of citizen phone numbers.

## Case intelligence and lawyer recommendations

When a citizen creates a case, the backend analyzes the title and issue description and classifies it into a supported category: Cyber Crime, Employment, Property / Rental, Family, Consumer, Criminal, Civil, or General. The citizen can choose a category manually instead. The case record stores the detected category, confidence estimate, detection method and whether automatic classification was used. This is a transparent keyword-based baseline, not a trained legal classifier; ambiguous or overlapping descriptions should be reviewed by the citizen or a qualified lawyer.

After saving the case, LegalEase finds active lawyers with **VERIFIED** profiles and ranks them using a weighted match: specialization (55 points), location (20 points), experience (15 points) and profile rating (10 points). The top matches are shown with their match score and reasons. The citizen can send a case request directly from this list. The existing lawyer accept/reject workflow, notifications and assignment timeline remain in place. The same recommendation list can be reopened from an unassigned case's details. Lawyer ratings are calculated from persisted client reviews rather than a preset default: only the citizen attached to a case can review its assigned lawyer, and only after the case reaches RESOLVED or CLOSED. Each case can contribute one review; its author can update that review. Ratings are recalculated from all reviews and shown with the review count. New lawyers start with no rating until a client submits a valid review.

Case cards and case pickers display the case title and relevant details instead of a generated `LE-YYYY-...` case number. MongoDB document IDs remain internal for API relationships and authorization.

Relevant authenticated endpoints:

```text
POST /api/cases/classify                 Preview automatic case classification
POST /api/cases                          Create a case and store classification metadata
GET  /api/cases/:id/recommendations      Get ranked verified-lawyer recommendations
POST /api/cases/requests                 Send a request to a selected lawyer
GET  /api/lawyers/:id/reviews            Read a lawyer's public reviews and aggregate rating
POST /api/lawyers/:id/reviews            Submit/update a review for an eligible completed case
```

## AI architecture

The AI assistant uses a simple local retrieval-augmented generation flow:

```text
Citizen question
      ↓
FastAPI AI service
      ↓
Local knowledge-base retrieval
      ↓
Relevant guidance + case context
      ↓
Gemini (when configured)
      ↓
Answer + retrieved source names
```

The knowledge base contains general legal guidance only. It is not a substitute for current statutes, court rules or professional legal advice. The assistant is instructed not to invent legal citations, deadlines, fees or authorities.

### AI answer formatting

AI assistant replies are rendered with `react-markdown` and `remark-gfm` for headings, lists, emphasis, links, tables and code blocks. Run `npm install` in `frontend` after this update to install the added packages and synchronize the lockfile. The backend and AI service now reduce case context to relevant fields and avoid sending or displaying nested MongoDB/user metadata.

## Document security

Uploaded files are **not** exposed with `express.static()`.

All downloads go through:

```text
GET /api/documents/:id/download
```

and require JWT authentication plus ownership/case-participant authorization.

Case-linked documents can be accessed by the citizen and the assigned lawyer. Only the document owner can delete the file.

## Supported document formats

- PDF
- DOCX
- TXT

Maximum upload size: 5 MB.

Traditional `.doc` files are intentionally not advertised or accepted because the project does not include a legacy `.doc` parser.

## Setup

### 1. MongoDB
Use MongoDB Atlas or local MongoDB.

### 2. Backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
AI_SERVICE_URL=http://127.0.0.1:8000
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Uploaded and generated documents are stored as authenticated Cloudinary assets. Set these three Cloudinary values in the backend environment; the API keeps downloads behind the existing user/case authorization checks. Existing database records that only contain a local `uploads/` path are not migrated automatically and must be re-uploaded.

Start:

```bash
npm run dev
```

### 3. AI service

```bash
cd ai-service
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
or
.venv\Scripts\activate
```

Install:

```bash
pip install -r requirements.txt
```

Create `ai-service/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.6-flash
CLIENT_URL=http://localhost:5173
```

Start:

```bash
uvicorn app.main:app --reload --port 8000
```

If `GEMINI_API_KEY` is empty or Gemini is temporarily unreachable, document summarization still returns a local extractive Markdown summary that highlights key clauses, dates and monetary amounts. When Gemini is configured, long documents are processed in sections and consolidated. Scanned/image-only PDFs still require OCR before their text can be summarized. The Documents page renders summaries with React Markdown and GitHub-flavoured Markdown support.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

`frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Deploying frontend and backend separately

- On Render, set the backend root directory to `backend`, use Node.js 20.19 or later, and use `npm install` / `npm start`. Configure `MONGO_URI`, `JWT_SECRET`, `AI_SERVICE_URL`, `FRONTEND_URL`, and the three `CLOUDINARY_*` variables in the Render environment. Set `FRONTEND_URL` to the deployed Vercel origin (no path); comma-separated origins are supported.
- On Vercel, set the project root directory to `frontend`. Vercel builds with `npm run build` and serves `dist`; set `VITE_API_URL` to the Render API URL ending in `/api`. `VITE_SOCKET_URL` is optional and defaults to the origin of `VITE_API_URL`.
- The Vercel rewrite configuration supports direct navigation and refreshes on React Router routes.

## Demo accounts

Run:

```bash
cd backend
npm run seed
```

The seed creates the demo citizen and a **VERIFIED** demo lawyer.

```text
Citizen
email: citizen@legalease.demo
password: Citizen@123

Lawyer
email: lawyer@legalease.demo
password: Lawyer@123
```

## Demo flow

### Citizen
1. Login.
2. Create a case such as `Rental Deposit Dispute` and describe the issue in detail. Keep **Auto detect** selected or choose a case type manually.
3. Review the automatically ranked verified lawyers and their match reasons.
4. Select **Request lawyer** for the lawyer you want. You can also reopen recommendations from the unassigned case details.
5. The lawyer receives a notification and can accept or reject the request.
6. Upload a PDF/DOCX/TXT and optionally link it to the case.
7. Download the document through the authenticated download action.
8. Run **Summarize** on a text-based document.
9. Open **AI Assistant** and ask a question such as: `What should I preserve for a rental deposit dispute?`
10. View notifications after the lawyer responds.

### Lawyer
1. Login with the lawyer account.
2. Open **Case Requests** and accept the citizen request.
3. Open **My Cases**.
4. Open **Documents** to see the case-linked document.
5. Download or summarize the document.
6. Schedule a future hearing.
7. Use **Messages** to communicate with the connected citizen.


## MongoDB Atlas DNS troubleshooting

The backend configures Node.js DNS before opening the Mongoose connection using `8.8.8.8` and `8.8.4.4`. If your network blocks those DNS servers, set `DNS_SERVERS` in `backend/.env` to resolver IPs allowed by your network, for example `DNS_SERVERS=1.1.1.1,1.0.0.1`. Restart the backend after changing configuration.

This resolves DNS configuration only; MongoDB Atlas authentication errors (`bad auth`) require checking the database username/password and URI encoding separately.


## Nearby legal resources

Citizens can open **Nearby Legal Resources** from the sidebar to search Google Maps for advocates and law firms, courts and tribunals, police stations, and District Legal Services Authority / free legal aid offices. Search by city, locality or PIN code, or allow browser location access. Results are supplied by Google Maps and should be verified with the organization before visiting. For emergencies in India call 112; the NALSA legal-aid helpline is 15100.

## Payment module removal

The Razorpay payment and consultation checkout module has been removed from the frontend and backend. Lawyer discovery and case-request submission remain available without in-app payment processing.

## Multilingual interface and voice accessibility

LegalEase includes an English (India), Kannada and Hindi interface language setting. The selected locale is persisted in the browser (`legalease_language`) and shared through `LanguageContext`, so the preference remains active while navigating between application pages. Translation strings are maintained in `frontend/src/services/translations.js` and locale metadata is maintained in `frontend/src/services/languages.js`.

The global voice controls are available on the public landing page, authentication screens and signed-in application shell. They provide page read-aloud (text-to-speech) and voice navigation/dictation (speech recognition) using the currently selected locale. The reusable `MultilingualVoiceInput` and `useSpeech` hook share the same locale configuration. Voice navigation supports the primary citizen/lawyer/admin destinations and spoken legal questions can be passed to the AI assistant where the user's role has access.

Nearby Legal Resources and the administrator navigation/dashboard labels have dedicated English, Kannada and Hindi translations. Official government resource URLs remain unchanged; only the descriptions and interface labels are translated. External government websites may have their own language controls and are not translated by LegalEase.

**Browser/device note:** Speech recognition and speech synthesis depend on browser support and installed operating-system voices. Chrome/Edge generally provide the most consistent Web Speech API support. Kannada or Hindi playback may be unavailable on a device without the corresponding system voice; LegalEase reports that limitation rather than silently speaking with an unrelated language voice. Microphone access also requires HTTPS (except localhost) and user permission.

**Verification note:** The source-level translation key parity and references were checked for English, Kannada and Hindi. A production Vite build was not run in this environment because dependency installation did not complete within the available execution window. Please run `npm install` and `npm run build` in `frontend` before deployment, then test microphone and TTS behavior on the target browsers/devices.

## Multilingual and voice support

LegalEase includes shared English (India), Kannada, and Hindi language dictionaries. The selected language is stored in browser local storage and is exposed through the shared application language context, so the dashboard language selector is available to Citizen, Lawyer, and Admin roles. Document Generator voice-field language changes also update the shared language preference.

Voice input uses the browser Speech Recognition API and text-to-speech uses SpeechSynthesis. These browser services require microphone permission and depend on the language recognition service and speech voices installed by the browser/operating system. For the most consistent support, use a current Chrome or Edge browser and install Kannada/Hindi speech voices in the operating system when they are not already available. The application reports when a requested speech voice is unavailable rather than silently speaking with a different language voice.

### Verify translation dictionaries

From the `frontend` directory run:

```bash
npm run check:i18n
```

This checks that English, Kannada, and Hindi contain the same translation keys, validates the language recognition/synthesis locales, and checks translation interpolation for voice labels.


### Admin audit privacy and lawyer client contact details

The admin audit table displays the target category (such as CASE or LAWYER) without exposing internal target record IDs or IP addresses. Audit CSV exports follow the same display policy. The audit API omits IP and target ID fields from returned records. Lawyers can view the registered phone number of clients associated with their cases on the Clients page; phone numbers use a tap-to-call link where supported.
