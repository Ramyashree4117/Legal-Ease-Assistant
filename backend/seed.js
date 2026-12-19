import "dotenv/config";

import bcrypt from "bcryptjs";

import { connectDB } from "./config/db.js";

import User from "./models/User.js";
import LawyerProfile from "./models/LawyerProfile.js";
import Case from "./models/Case.js";
import Hearing from "./models/Hearing.js";
import Notification from "./models/Notification.js";

await connectDB();

const citizenPassword =
  await bcrypt.hash("Citizen@123", 12);

const lawyerPassword =
  await bcrypt.hash("Lawyer@123", 12);

const citizen =
  await User.findOneAndUpdate(
    {
      email: "citizen@legalease.demo",
    },
    {
      name: "Demo Citizen",
      email: "citizen@legalease.demo",
      password: citizenPassword,
      role: "CITIZEN",
      location: "Bengaluru, Karnataka",
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );
const lawyer =
  await User.findOneAndUpdate(
    {
      email: "lawyer@legalease.demo",
    },
    {
      name: "Adv. Demo Lawyer",
      email: "lawyer@legalease.demo",
      password: lawyerPassword,
      role: "LAWYER",
      location: "Bengaluru, Karnataka",
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );

await LawyerProfile.findOneAndUpdate(
  {
    userId: lawyer._id,
  },
  {
    userId: lawyer._id,
    barId: "DEMO-BAR-001",
    specialization: [
      "Civil Law",
      "Property Law",
      "Consumer Law",
    ],
    experience: 8,
    bio:
      "Demo lawyer profile for LegalEase testing.",
    location: "Bengaluru, Karnataka",
    availability:
      "Mon-Fri, 10 AM-6 PM",
    rating: 0,
    verificationStatus: "VERIFIED",
  },
  {
    upsert: true,
    returnDocument: "after",
    setDefaultsOnInsert: true,
  }
);
const demoCase =
  await Case.findOneAndUpdate(
    {
    },
    {
      title: "Rental Deposit Dispute",
      description:
        "Demo case for testing LegalEase case tracking.",
      caseType: "Property / Rental",

      citizenId: citizen._id,
      lawyerId: lawyer._id,

      status: "IN_PROGRESS",

      location:
        "Bengaluru, Karnataka",

      court: "Bengaluru District Court",

      statusHistory: [
        {
          status: "CREATED",
          changedBy: citizen._id,
          note: "Demo case created.",
        },
        {
          status: "LAWYER_REQUESTED",
          changedBy: citizen._id,
          note:
            "Citizen requested legal assistance.",
        },
        {
          status: "LAWYER_ASSIGNED",
          changedBy: lawyer._id,
          note:
            "Demo lawyer accepted the case.",
        },
        {
          status: "IN_PROGRESS",
          changedBy: lawyer._id,
          note:
            "Initial case review is in progress.",
        },
      ],
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );

const hearingDate =
  new Date(
    Date.now() +
      7 * 24 * 60 * 60 * 1000
  );

const hearing =
  await Hearing.findOneAndUpdate(
    {
      caseId: demoCase._id,
      type: "Demo Court Hearing",
    },
    {
      caseId: demoCase._id,
      lawyerId: lawyer._id,
      citizenId: citizen._id,
      date: hearingDate,
      type: "Demo Court Hearing",
      location:
        "Bengaluru District Court",
      notes:
        "Demo hearing created for testing the LegalEase dashboard.",
      status: "SCHEDULED",
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );
demoCase.nextHearing = hearing.date;

await demoCase.save();



await Notification.deleteMany({
  $or: [
    {
      userId: citizen._id,
      relatedCaseId: demoCase._id,
    },
    {
      userId: lawyer._id,
      relatedCaseId: demoCase._id,
    },
  ],
});


await Notification.insertMany([
  {
    userId: citizen._id,
    title: "Welcome to LegalEase",
    message:
      "Your demo LegalEase account is ready. Explore the AI assistant, documents, cases.",
    type: "WELCOME",
    isRead: false,
  },
  {
    userId: citizen._id,
    title: "Lawyer assigned",
    message:
      "Adv. Demo Lawyer has been assigned to your Rental Deposit Dispute case.",
    type: "CASE_ASSIGNED",
    relatedCaseId: demoCase._id,
    isRead: false,
  },
  {
    userId: citizen._id,
    title: "Hearing scheduled",
    message:
      `Your demo hearing is scheduled for ${hearingDate.toLocaleString()}.`,
    type: "HEARING",
    relatedCaseId: demoCase._id,
    isRead: false,
  },
]);


await Notification.insertOne({
  userId: lawyer._id,
  title: "Demo case assigned",
  message:
    "You are assigned to the Rental Deposit Dispute demo case.",
  type: "CASE_ASSIGNED",
  relatedCaseId: demoCase._id,
  isRead: false,
});

console.log("");
console.log("======================================");
console.log("LegalEase demo data ready");
console.log("======================================");
console.log("");
console.log(
  "Citizen:"
);
console.log(
  "citizen@legalease.demo / Citizen@123"
);
console.log("");
console.log(
  "Lawyer:"
);
console.log(
  "lawyer@legalease.demo / Lawyer@123"
);
console.log("");
console.log(
  "Demo Case:",
);
console.log(
  "Demo Hearing:",
  hearing.date.toLocaleString()
);
console.log("");
console.log(
  "Demo notifications created successfully."
);
console.log("");

process.exit(0);