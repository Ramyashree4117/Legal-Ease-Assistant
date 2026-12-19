import re
from typing import Optional

LEGAL_TOPICS: list[dict] = [
    {
        "id": "jurisdiction",
        "keywords": ("jurisdiction", "territorial", "pecuniary", "subject matter", "which court", "competent court", "ನ್ಯಾಯವ್ಯಾಪ್ತಿ", "अधिकार क्षेत्र"),
        "en": (
            "### What is Jurisdiction?\n\n"
            "**Jurisdiction** is the legal authority of a court, tribunal, or official body to hear a case, make decisions, and enforce orders.\n\n"
            "In practice, jurisdiction is decided on three main grounds:\n"
            "1. **Territorial Jurisdiction (Where):** Based on where the dispute happened, where the property is located, or where the defendant/opposite party resides or conducts business.\n"
            "2. **Pecuniary Jurisdiction (How much):** Based on the monetary value of the claim (different civil courts or consumer commissions handle different claim limits).\n"
            "3. **Subject-Matter Jurisdiction (What type):** Based on the nature of the dispute—for example, Consumer Forum for defective goods/services, Labour Court for employment disputes, Family Court for matrimonial matters, or Criminal Court for offences.\n\n"
            "**Why it matters:** Filing a case in a forum without jurisdiction can lead to dismissal or transfer delays."
        ),
        "kn": (
            "### ನ್ಯಾಯವ್ಯಾಪ್ತಿ (Jurisdiction) ಎಂದರೇನು?\n\n"
            "**ನ್ಯಾಯವ್ಯಾಪ್ತಿ (Jurisdiction)** ಎಂದರೆ ಒಂದು ಪ್ರಕರಣವನ್ನು ವಿಚಾರಣೆ ನಡೆಸಲು, ತೀರ್ಪು ನೀಡಲು ಮತ್ತು ಆದೇಶಗಳನ್ನು ಜಾರಿಗೊಳಿಸಲು ನ್ಯಾಯಾಲಯ, ನ್ಯಾಯಮಂಡಳಿ ಅಥವಾ ಅಧಿಕೃತ ಪ್ರಾಧಿಕಾರಕ್ಕೆ ಇರುವ ಕಾನೂನುಬದ್ಧ ಅಧಿಕಾರ.\n\n"
            "ಸಾಮಾನ್ಯವಾಗಿ ನ್ಯಾಯವ್ಯಾಪ್ತಿಯನ್ನು ಮೂರು ಅಂಶಗಳ ಆಧಾರದ ಮೇಲೆ ನಿರ್ಧರಿಸಲಾಗುತ್ತದೆ:\n"
            "1. **ಪ್ರಾದೇಶಿಕ ನ್ಯಾಯವ್ಯಾಪ್ತಿ (Territorial):** ವಿವಾದ ಎಲ್ಲಿ ನಡೆದಿದೆ, ಆಸ್ತಿ ಎಲ್ಲಿ ಇದೆ, ಅಥವಾ ಎದುರುದಾರರು ಎಲ್ಲಿ ವಾಸಿಸುತ್ತಾರೆ/ವ್ಯವಹರಿಸುತ್ತಾರೆ ಎಂಬುದರ ಆಧಾರದ ಮೇಲೆ.\n"
            "2. **ಹಣಕಾಸಿನ ನ್ಯಾಯವ್ಯಾಪ್ತಿ (Pecuniary):** ದಾವೆಯ ಹಣಕಾಸಿನ ಮೌಲ್ಯದ ಆಧಾರದ ಮೇಲೆ.\n"
            "3. **ವಿಷಯಾಧಾರಿತ ನ್ಯಾಯವ್ಯಾಪ್ತಿ (Subject-Matter):** ವಿವಾದದ ಸ್ವರೂಪದ ಆಧಾರದ ಮೇಲೆ (ಉದಾ: ಗ್ರಾಹಕ ವಿವಾದಗಳಿಗೆ ಗ್ರಾಹಕ ವೇದಿಕೆ, ಕುಟುಂಬ ವಿಷಯಗಳಿಗೆ ಕೌಟುಂಬಿಕ ನ್ಯಾಯಾಲಯ).\n\n"
            "**ಮಹತ್ವ:** ಸರಿಯಾದ ನ್ಯಾಯವ್ಯಾಪ್ತಿ ಇಲ್ಲದ ವೇದಿಕೆಯಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿದರೆ ಪ್ರಕರಣ ತಿರಸ್ಕೃತವಾಗಬಹುದು ಅಥವಾ ವಿಳಂಬವಾಗಬಹುದು."
        ),
        "hi": (
            "### अधिकार क्षेत्र (Jurisdiction) क्या है?\n\n"
            "**अधिकार क्षेत्र (Jurisdiction)** का अर्थ किसी न्यायालय, न्यायाधिकरण या अधिकृत निकाय को किसी मामले की सुनवाई करने, निर्णय देने और आदेश लागू करने का कानूनी अधिकार है।\n\n"
            "आमतौर पर अधिकार क्षेत्र तीन आधारों पर तय होता है:\n"
            "1. **क्षेत्रीय अधिकार क्षेत्र (Territorial):** विवाद कहाँ हुआ, संपत्ति कहाँ स्थित है, या विपक्षी कहाँ रहता/व्यवसाय करता है।\n"
            "2. **आर्थिक अधिकार क्षेत्र (Pecuniary):** दावे की धनराशि के आधार पर।\n"
            "3. **विषय-वस्तु अधिकार क्षेत्र (Subject-Matter):** विवाद के प्रकार के आधार पर (जैसे उपभोक्ता विवाद के लिए उपभोक्ता आयोग, पारिवारिक मामलों के लिए परिवार न्यायालय)।\n\n"
            "**महत्व:** गलत अधिकार क्षेत्र में मामला दायर करने पर वह खारिज या स्थानांतरित हो सकता है।"
        ),
    },
    {
        "id": "fir",
        "keywords": ("fir", "first information report", "police complaint", "zero fir", "cognizable", "ಎಫ್‌ಐಆರ್", "एफआईआर"),
        "en": (
            "### What is an FIR (First Information Report)?\n\n"
            "An **FIR** is a written document prepared by the police when they receive information about the commission of a **cognizable offence** (serious offences where police can investigate without prior court permission).\n\n"
            "- **Who can file:** The victim, a witness, or anyone with knowledge of the offence.\n"
            "- **Zero FIR:** If the incident occurred outside the local police station's area, a police station can still record a Zero FIR and transfer it to the station with territorial jurisdiction.\n"
            "- **Your right:** You are entitled to a free copy of the registered FIR."
        ),
        "kn": (
            "### ಎಫ್‌ಐಆರ್ (FIR) ಎಂದರೇನು?\n\n"
            "**FIR (First Information Report)** ಎಂದರೆ ಗಂಭೀರ ಅಪರಾಧದ (cognizable offence) ಮಾಹಿತಿ ಪೊಲೀಸರಿಗೆ ದೊರೆತಾಗ ಅವರು ದಾಖಲಿಸುವ ಮೊದಲ ಲಿಖಿತ ವರದಿ.\n\n"
            "- ಸಂತ್ರಸ್ತರು, ಸಾಕ್ಷಿದಾರರು ಅಥವಾ ಅಪರಾಧದ ಮಾಹಿತಿ ಇರುವ ಯಾರಾದರೂ ದೂರು ನೀಡಬಹುದು.\n"
            "- **Zero FIR:** ಘಟನೆ ಬೇರೆ ಠಾಣೆಯ ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ನಡೆದಿದ್ದರೂ, ಹತ್ತಿರದ ಠಾಣೆಯಲ್ಲಿ Zero FIR ದಾಖಲಿಸಿ ಸಂಬಂಧಿತ ಠಾಣೆಗೆ ವರ್ಗಾಯಿಸಬಹುದು.\n"
            "- ದಾಖಲಾದ FIR ನ ಉಚಿತ ಪ್ರತಿಯನ್ನು ಪಡೆಯುವುದು ನಿಮ್ಮ ಹಕ್ಕು."
        ),
        "hi": (
            "### एफआईआर (FIR) क्या है?\n\n"
            "**FIR (प्रथम सूचना रिपोर्ट)** एक लिखित दस्तावेज़ है जिसे पुलिस किसी **संज्ञेय अपराध** की सूचना मिलने पर दर्ज करती है।\n\n"
            "- पीड़ित, गवाह या अपराध की जानकारी रखने वाला कोई भी व्यक्ति FIR दर्ज करा सकता है।\n"
            "- **Zero FIR:** यदि घटना किसी अन्य थाने के क्षेत्र में हुई हो, तब भी पास का थाना Zero FIR दर्ज कर संबंधित थाने को भेज सकता है।\n"
            "- दर्ज FIR की निःशुल्क प्रति प्राप्त करना आपका अधिकार है।"
        ),
    },
    {
        "id": "legal_notice",
        "keywords": ("legal notice", "demand notice", "notice period", "show cause", "ಕಾನೂನು ನೋಟಿಸ್", "कानूनी नोटिस"),
        "en": (
            "### What is a Legal Notice?\n\n"
            "A **Legal Notice** is a formal written communication sent by one party (or their advocate) to another, stating a grievance or demand and giving a specific timeframe to resolve it before initiating court proceedings.\n\n"
            "- It puts the other party on formal record and often resolves disputes without litigation.\n"
            "- Always keep proof of dispatch and delivery (such as Speed Post receipt / tracking or email record)."
        ),
        "kn": (
            "### ಕಾನೂನು ನೋಟಿಸ್ (Legal Notice) ಎಂದರೇನು?\n\n"
            "**ಕಾನೂನು ನೋಟಿಸ್** ಎಂದರೆ ನ್ಯಾಯಾಲಯದ ಮೊರೆ ಹೋಗುವ ಮೊದಲು, ಒಂದು ಪಕ್ಷವು ಇನ್ನೊಂದು ಪಕ್ಷಕ್ಕೆ ತಮ್ಮ ದೂರು ಅಥವಾ ಬೇಡಿಕೆಯನ್ನು ತಿಳಿಸಿ ಪರಿಹಾರಕ್ಕಾಗಿ ನಿರ್ದಿಷ್ಟ ಕಾಲಾವಕಾಶ ನೀಡುವ ಅಧಿಕೃತ ಲಿಖಿತ ಸೂಚನೆಯಾಗಿದೆ.\n\n"
            "- ಕಳುಹಿಸಿದ ಮತ್ತು ತಲುಪಿದ ಪುರಾವೆಯನ್ನು (Speed Post ರಶೀದಿ / ಇಮೇಲ್) ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ."
        ),
        "hi": (
            "### कानूनी नोटिस (Legal Notice) क्या है?\n\n"
            "**कानूनी नोटिस** एक औपचारिक लिखित सूचना है जो एक पक्ष दूसरे पक्ष को अपनी शिकायत या मांग बताते हुए और मामला अदालत में ले जाने से पहले समाधान के लिए समय देते हुए भेजता है।\n\n"
            "- भेजने और डिलीवरी का प्रमाण (जैसे स्पीड पोस्ट रसीद या ईमेल रिकॉर्ड) हमेशा सुरक्षित रखें।"
        ),
    },
    {
        "id": "bail",
        "keywords": ("bail", "anticipatory bail", "bailable", "non-bailable", "arrest", "ಜಾಮೀನು", "जमानत"),
        "en": (
            "### What is Bail?\n\n"
            "**Bail** is the temporary release of an accused person awaiting trial or investigation, usually on furnishing a personal bond or surety to appear before the court when required.\n\n"
            "- **Regular Bail:** Sought after arrest.\n"
            "- **Anticipatory Bail:** Sought before arrest when a person reasonably apprehends arrest in a non-bailable offence.\n"
            "- In **bailable offences**, bail is generally a matter of right; in **non-bailable offences**, it is at the court's discretion."
        ),
        "kn": (
            "### ಜಾಮೀನು (Bail) ಎಂದರೇನು?\n\n"
            "**ಜಾಮೀನು** ಎಂದರೆ ವಿಚಾರಣೆ ಅಥವಾ ತನಿಖೆ ನಡೆಯುತ್ತಿರುವಾಗ ಬಂಧಿತ ವ್ಯಕ್ತಿಗೆ ನ್ಯಾಯಾಲಯದ ಮುಂದೆ ಹಾಜರಾಗುವ ಷರತ್ತಿನ ಮೇಲೆ ನೀಡಲಾಗುವ ತಾತ್ಕಾಲಿಕ ಬಿಡುಗಡೆ.\n\n"
            "- **ನಿರೀಕ್ಷಣಾ ಜಾಮೀನು (Anticipatory Bail):** ಬಂಧನವಾಗುವ ಸಾಧ್ಯತೆ ಇದ್ದಾಗ ಬಂಧನಕ್ಕೂ ಮುನ್ನವೇ ನ್ಯಾಯಾಲಯದಿಂದ ಪಡೆಯುವ ಜಾಮೀನು."
        ),
        "hi": (
            "### जमानत (Bail) क्या है?\n\n"
            "**जमानत** किसी आरोपी व्यक्ति को मुकदमे या जांच के दौरान अदालत में पेश होने की शर्त पर दी जाने वाली अस्थायी रिहाई है।\n\n"
            "- **अग्रिम जमानत (Anticipatory Bail):** गिरफ्तारी की आशंका होने पर गिरफ्तारी से पहले ली जाने वाली जमानत।"
        ),
    },
    {
        "id": "rental_deposit",
        "keywords": ("rent", "rental", "deposit", "landlord", "tenant", "eviction", "lease", "ಬಾಡಿಗೆ", "ಠೇವಣಿ", "किराया"),
        "en": (
            "### Rental & Security Deposit Disputes\n\n"
            "When a tenancy ends, a landlord is generally expected to return the security deposit after legitimate, documented deductions (such as unpaid rent or damage beyond normal wear and tear).\n\n"
            "- Keep the **rental agreement**, **payment receipts**, **handover/key-return proof**, and **move-out photos/videos**.\n"
            "- Send a written demand/request first asking for the refund or itemized bills for any deductions."
        ),
        "kn": (
            "### ಬಾಡಿಗೆ ಮತ್ತು ಭದ್ರತಾ ಠೇವಣಿ ವಿವಾದಗಳು\n\n"
            "ಬಾಡಿಗೆ ಒಪ್ಪಂದ ಮುಗಿದ ನಂತರ, ಬಾಕಿ ಬಾಡಿಗೆ ಅಥವಾ ನೈಜ ಹಾನಿಯ ದಾಖಲಿತ ಕಡಿತಗಳನ್ನು ಹೊರತುಪಡಿಸಿ ಉಳಿದ ಭದ್ರತಾ ಠೇವಣಿಯನ್ನು ಮರಳಿಸಬೇಕು.\n\n"
            "- ಬಾಡಿಗೆ ಒಪ್ಪಂದ, ಪಾವತಿ ರಶೀದಿಗಳು, ಕೀಲಿ ಹಸ್ತಾಂತರದ ಪುರಾವೆ ಮತ್ತು ಮನೆಯ ಫೋಟೋಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ."
        ),
        "hi": (
            "### किराया और सुरक्षा जमा (Security Deposit) विवाद\n\n"
            "किराया अवधि समाप्त होने पर मकान मालिक को वैध और प्रमाणित कटौतियों के बाद शेष सुरक्षा जमा राशि वापस करनी होती है।\n\n"
            "- किराया समझौता, भुगतान रसीदें, चाबी सौंपने का प्रमाण और घर की तस्वीरें सुरक्षित रखें।"
        ),
    },
    {
        "id": "consumer",
        "keywords": ("consumer", "defective", "refund", "warranty", "e-daakhil", "service deficiency", "ಗ್ರಾಹಕ", "उपभोक्ता"),
        "en": (
            "### Consumer Complaints & Consumer Commissions\n\n"
            "If you received **defective goods** or **deficient service**, you can raise a written complaint with the seller/service provider first, and if unresolved, file a consumer complaint (including online via **e-Daakhil**).\n\n"
            "- Preserve invoices, warranty cards, screenshots, and written communication."
        ),
        "kn": (
            "### ಗ್ರಾಹಕ ದೂರುಗಳು\n\n"
            "ದೋಷಪೂರಿತ ವಸ್ತು ಅಥವಾ ಸೇವಾ ಕೊರತೆ ಇದ್ದಲ್ಲಿ, ಮೊದಲು ಮಾರಾಟಗಾರರಿಗೆ ಲಿಖಿತ ದೂರು ನೀಡಿ; ಪರಿಹಾರ ಸಿಗದಿದ್ದರೆ ಗ್ರಾಹಕ ಆಯೋಗದಲ್ಲಿ (e-Daakhil ಮೂಲಕವೂ) ದೂರು ದಾಖಲಿಸಬಹುದು."
        ),
        "hi": (
            "### उपभोक्ता शिकायतें\n\n"
            "यदि आपको खराब सामान या खराब सेवा मिली है, तो पहले विक्रेता को लिखित शिकायत भेजें; समाधान न होने पर उपभोक्ता आयोग (ऑनलाइन e-Daakhil सहित) में शिकायत दर्ज की जा सकती है।"
        ),
    },
    {
        "id": "limitation",
        "keywords": ("limitation", "time limit", "deadline", "time-barred", "ಕಾಲಮಿತಿ", "समय सीमा"),
        "en": (
            "### What is Limitation Period?\n\n"
            "A **Limitation Period** is the maximum legal time window within which a party must file a lawsuit, appeal, or claim after the cause of action arises. Filing after the deadline can make a claim time-barred unless condonation is permitted by law."
        ),
        "kn": (
            "### ಕಾಲಮಿತಿ ಅವಧಿ (Limitation Period) ಎಂದರೇನು?\n\n"
            "**ಕಾಲಮಿತಿ ಅವಧಿ** ಎಂದರೆ ವಿವಾದ ಉದ್ಭವಿಸಿದ ದಿನಾಂಕದಿಂದ ನ್ಯಾಯಾಲಯದಲ್ಲಿ ದಾವೆ ಅಥವಾ ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಕಾನೂನು ನಿಗದಿಪಡಿಸಿರುವ ಗರಿಷ್ಠ ಕಾಲಾವಕಾಶ."
        ),
        "hi": (
            "### परिसीमा अवधि (Limitation Period) क्या है?\n\n"
            "**परिसीमा अवधि** वह अधिकतम कानूनी समय-सीमा है जिसके भीतर विवाद उत्पन्न होने के बाद मुकदमा या दावा दायर किया जाना आवश्यक होता है।"
        ),
    },
    {
        "id": "article_21",
        "keywords": ("article 21", "right to life", "personal liberty", "ಆರ್ಟಿಕಲ್ 21", "ಅನುಚ್ಛೇದ 21", "अनुच्छेद 21"),
        "en": (
            "### Article 21 of the Constitution of India\n\n"
            "**Article 21** guarantees the **Protection of Life and Personal Liberty**:\n\n"
            "> *\"No person shall be deprived of his life or personal liberty except according to procedure established by law.\"*\n\n"
            "- **Who it protects:** Applies to **every person** (both citizens and non-citizens).\n"
            "- **Expanded scope:** Through Supreme Court rulings, Article 21 includes the right to live with human dignity, right to privacy, right to clean environment, right to speedy trial, right to free legal aid, and right to livelihood.\n"
            "- **Legal remedy:** Violations of Fundamental Rights under Article 21 can be challenged via writ petitions before the High Court (Article 226) or Supreme Court (Article 32)."
        ),
        "kn": (
            "### ಭಾರತೀಯ ಸಂವಿಧಾನದ ಅನುಚ್ಛೇದ 21 (Article 21)\n\n"
            "**ಅನುಚ್ಛೇದ 21** **ಜೀವಿಸುವ ಹಕ್ಕು ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯದ ರಕ್ಷಣೆ**ಯನ್ನು ಖಾತರಿಪಡಿಸುತ್ತದೆ:\n\n"
            "- ಕಾನೂನಿನಿಂದ ಸ್ಥಾಪಿತವಾದ ಕಾರ್ಯವಿಧಾನವನ್ನು ಹೊರತುಪಡಿಸಿ, ಯಾವುದೇ ವ್ಯಕ್ತಿಯ ಜೀವ ಅಥವಾ ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯವನ್ನು ಕಸಿದುಕೊಳ್ಳುವಂತಿಲ್ಲ.\n"
            "- ಇದು ನಾಗರಿಕರು ಮತ್ತು ನಾಗರಿಕರಲ್ಲದ **ಎಲ್ಲಾ ವ್ಯಕ್ತಿಗಳಿಗೂ** ಅನ್ವಯಿಸುತ್ತದೆ.\n"
            "- ಗೌರವದಿಂದ ಬದುಕುವ ಹಕ್ಕು, ಗೌಪ್ಯತೆಯ ಹಕ್ಕು, ತ್ವರಿತ ವಿಚಾರಣೆಯ ಹಕ್ಕು ಮತ್ತು ಉಚಿತ ಕಾನೂನು ನೆರವಿನ ಹಕ್ಕುಗಳು ಇದರ ವ್ಯಾಪ್ತಿಗೆ ಬರುತ್ತವೆ."
        ),
        "hi": (
            "### भारतीय संविधान का अनुच्छेद 21 (Article 21)\n\n"
            "**अनुच्छेद 21** **प्राण और दैहिक स्वतंत्रता का संरक्षण** प्रदान करता है:\n\n"
            "- कानून द्वारा स्थापित प्रक्रिया के बिना किसी भी व्यक्ति को उसके जीवन या व्यक्तिगत स्वतंत्रता से वंचित नहीं किया जा सकता।\n"
            "- यह अधिकार **सभी व्यक्तियों** (नागरिकों और गैर-नागरिकों दोनों) को प्राप्त है।\n"
            "- इसमें गरिमा के साथ जीने का अधिकार, निजता का अधिकार, त्वरित सुनवाई और निःशुल्क कानूनी सहायता का अधिकार शामिल है।"
        ),
    },
    {
        "id": "fundamental_rights",
        "keywords": ("article 14", "article 19", "article 32", "article 226", "fundamental right", "habeas corpus", "writ", "ಮೂಲಭೂತ ಹಕ್ಕು", "मौलिक अधिकार"),
        "en": (
            "### Key Fundamental Rights & Constitutional Remedies (India)\n\n"
            "- **Article 14:** Equality before the law and equal protection of the laws.\n"
            "- **Article 19:** Freedoms of speech/expression, assembly, association, movement, residence, and profession (subject to reasonable restrictions).\n"
            "- **Article 21:** Protection of life and personal liberty.\n"
            "- **Article 32 & 226:** Right to Constitutional Remedies — filing writ petitions (such as *Habeas Corpus*, *Mandamus*, *Certiorari*) in the Supreme Court (Art. 32) or High Court (Art. 226)."
        ),
        "kn": (
            "### ಪ್ರಮುಖ ಮೂಲಭೂತ ಹಕ್ಕುಗಳು (ಭಾರತೀಯ ಸಂವಿಧಾನ)\n\n"
            "- **ಅನುಚ್ಛೇದ 14:** ಕಾನೂನಿನ ಮುಂದೆ ಸಮಾನತೆ.\n"
            "- **ಅನುಚ್ಛೇದ 19:** ವಾಕ್ ಸ್ವಾತಂತ್ರ್ಯ ಮತ್ತು ಅಭಿವ್ಯಕ್ತಿ ಸ್ವಾತಂತ್ರ್ಯ ಸೇರಿದಂತೆ ಆರು ಮೂಲಭೂತ ಸ್ವಾತಂತ್ರ್ಯಗಳು.\n"
            "- **ಅನುಚ್ಛೇದ 21:** ಜೀವ ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯದ ರಕ್ಷಣೆ.\n"
            "- **ಅನುಚ್ಛೇದ 32 ಮತ್ತು 226:** ಮೂಲಭೂತ ಹಕ್ಕುಗಳ ಉಲ್ಲಂಘನೆಯಾದಾಗ ಸುಪ್ರೀಂ ಕೋರ್ಟ್ / ಹೈಕೋರ್ಟ್‌ನಲ್ಲಿ ರಿಟ್ ಅರ್ಜಿ (Writ Petition) ಸಲ್ಲಿಸುವ ಹಕ್ಕು."
        ),
        "hi": (
            "### प्रमुख मौलिक अधिकार एवं संवैधानिक उपचार (भारत)\n\n"
            "- **अनुच्छेद 14:** कानून के समक्ष समानता।\n"
            "- **अनुच्छेद 19:** वाक् एवं अभिव्यक्ति की स्वतंत्रता सहित छह बुनियादी स्वतंत्रताएँ।\n"
            "- **अनुच्छेद 21:** जीवन और व्यक्तिगत स्वतंत्रता की सुरक्षा।\n"
            "- **अनुच्छेद 32 और 226:** मौलिक अधिकारों के उल्लंघन पर सुप्रीम कोर्ट (Art. 32) या हाई कोर्ट (Art. 226) में रिट याचिका दायर करने का अधिकार।"
        ),
    },
    {
        "id": "cheque_bounce",
        "keywords": ("cheque bounce", "dishonour", "section 138", "negotiable instruments", "ಚೆಕ್ ಬೌನ್ಸ್", "चेक बाउंस"),
        "en": (
            "### Cheque Bounce / Dishonour of Cheque\n\n"
            "When a cheque is dishonoured (e.g., due to insufficient funds), a payee typically sends a **statutory written demand notice** to the drawer within the prescribed period after receiving the bank's return memo, giving **15 days** to make payment before initiating legal action.\n\n"
            "- Preserve the original dishonoured cheque, the bank return memo, and proof of notice dispatch."
        ),
        "kn": (
            "### ಚೆಕ್ ಬೌನ್ಸ್ (Cheque Dishonour)\n\n"
            "ಚೆಕ್ ಅಮಾನ್ಯಗೊಂಡಾಗ (ಉದಾ: ಖಾತೆಯಲ್ಲಿ ಹಣವಿಲ್ಲದಿದ್ದಾಗ), ಬ್ಯಾಂಕ್ ಮೆಮೊ ಬಂದ ನಂತರ ನಿಗದಿತ ಅವಧಿಯೊಳಗೆ ಲಿಖಿತ ಬೇಡಿಕೆ ನೋಟಿಸ್ ಕಳುಹಿಸಿ **15 ದಿನಗಳ** ಒಳಗೆ ಪಾವತಿಸಲು ಸಮಯ ನೀಡಲಾಗುತ್ತದೆ. ಮೂಲ ಚೆಕ್ ಮತ್ತು ಬ್ಯಾಂಕ್ ಮೆಮೊವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇರಿಸಿ."
        ),
        "hi": (
            "### चेक बाउंस (Cheque Dishonour)\n\n"
            "चेक बाउंस होने पर बैंक रिटर्न मेमो मिलने के बाद निर्धारित समय के भीतर लिखित डिमांड नोटिस भेजकर भुगतान के लिए **15 दिन** का समय दिया जाता है। मूल चेक, बैंक मेमो और नोटिस की रसीद सुरक्षित रखें।"
        ),
    },
    {
        "id": "rti",
        "keywords": ("rti", "right to information", "public information officer", "ಮಾಹಿತಿ ಹಕ್ಕು", "सूचना का अधिकार"),
        "en": (
            "### Right to Information (RTI)\n\n"
            "Under the RTI Act, Indian citizens can request official records and information from public authorities by submitting an application (online or by post) with the prescribed fee to the department's **Public Information Officer (PIO)**."
        ),
        "kn": (
            "### ಮಾಹಿತಿ ಹಕ್ಕು (RTI)\n\n"
            "ಮಾಹಿತಿ ಹಕ್ಕು ಕಾಯ್ದೆಯಡಿ ನಾಗರಿಕರು ಸರ್ಕಾರಿ ಇಲಾಖೆಗಳ ಸಾರ್ವಜನಿಕ ಮಾಹಿತಿ ಅಧಿಕಾರಿಗೆ (PIO) ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಅಧಿಕೃತ ಮಾಹಿತಿ ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ಪಡೆಯಬಹುದು."
        ),
        "hi": (
            "### सूचना का अधिकार (RTI)\n\n"
            "RTI अधिनियम के तहत नागरिक किसी सरकारी विभाग के जन सूचना अधिकारी (PIO) को आवेदन देकर आधिकारिक रिकॉर्ड और जानकारी प्राप्त कर सकते हैं।"
        ),
    },
]


def match_legal_topic(query: str, lang_key: str) -> Optional[str]:
    """Return a direct, localized answer if the user's question matches a core legal concept."""
    q = (query or "").strip().lower()
    if not q:
        return None
    best_topic = None
    best_score = 0
    for topic in LEGAL_TOPICS:
        score = sum(len(kw.split()) for kw in topic["keywords"] if kw in q)
        if score > best_score:
            best_score = score
            best_topic = topic
    if not best_topic:
        return None
    return best_topic.get(lang_key) or best_topic["en"]


def extract_relevant_knowledge(query: str, knowledge: list[dict], max_snippets: int = 3) -> str:
    """Extract only relevant paragraphs from retrieved knowledge instead of dumping full files."""
    q_tokens = {t for t in re.findall(r"[a-zA-Z]{3,}", (query or "").lower())}
    scored_paras: list[tuple[int, str]] = []
    for item in knowledge:
        title = item.get("title", "")
        for para in re.split(r"\n{2,}", item.get("text", "")):
            clean = " ".join(para.split()).strip()
            if not clean or clean.startswith("#") and len(clean) < 50:
                continue
            p_tokens = {t for t in re.findall(r"[a-zA-Z]{3,}", clean.lower())}
            overlap = len(q_tokens & p_tokens)
            scored_paras.append((overlap, f"**{title}:** {clean}"))
    scored_paras.sort(key=lambda x: x[0], reverse=True)
    selected = [text for _, text in scored_paras[:max_snippets]]
    return "\n\n".join(selected)
