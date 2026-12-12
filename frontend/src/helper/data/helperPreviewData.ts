import type { DonationRecord, VolunteerProfileStatus } from "../../admin/types";
import type { HelperParticipation, HelperProfile } from "../HelperStore";
import {
  createEmptyVolunteerProfile,
  type VolunteerProfileForm,
  type VolunteerProfileStatus as VolunteerSetupStatus,
} from "../volunteerProfile";

export const ALL_STATES_PREVIEW_EMAIL = "preview.all@athar.test";
export const REJECTED_PREVIEW_EMAIL = "preview.rejected@athar.test";
export const NEEDS_INFO_PREVIEW_EMAIL = "preview.needinfo@athar.test";

const previewProfileDetails = {
  fullName: "Amina Benali",
  phone: "+212 661-234-567",
  city: "Marrakech",
  bio: "Community volunteer and regular supporter of education, health, and food-security campaigns.",
  photo: undefined,
  skills: ["First Aid", "Tutoring", "Community Outreach"],
  availability: "Saturday mornings and weekday evenings",
};

function completeVolunteerForm(city: string): VolunteerProfileForm {
  return {
    ...createEmptyVolunteerProfile(city),
    dateOfBirth: "1994-06-11",
    gender: "Prefer not to say",
    address: "12 Rue des Jardins, Marrakech",
    bloodType: "O+",
    emergencyContactName: "Youssef Benali",
    emergencyContactPhone: "+212 661-555-201",
    emergencyContactRelationship: "Brother",
    skills: ["First Aid", "Teaching", "Communication"],
    hasVolunteerExperience: "yes",
    experienceDescription: "Supported weekend literacy workshops with a local community association.",
    languages: ["Arabic", "French", "English"],
    certifications: [{ name: "First-Aid-Certificate.pdf", type: "application/pdf", size: 384_000, dataUrl: "" }],
    preferredCategories: ["Education", "Community Support", "Food Distribution"],
    availability: "weekends",
    preferredTimeSlots: ["Morning", "Afternoon"],
    preferredLocations: "Marrakech and nearby villages",
    maxTravelDistanceKm: "35",
    hasTransportation: "yes",
  };
}

const needsInfoVolunteerForm: VolunteerProfileForm = {
  ...createEmptyVolunteerProfile("Marrakech"),
  dateOfBirth: "1998-04-17",
  emergencyContactName: "Khadija Sekkat",
  emergencyContactPhone: "+212 663-219-409",
  skills: ["Teaching", "First Aid"],
  hasVolunteerExperience: "yes",
  languages: ["Arabic", "French"],
  preferredCategories: ["Education"],
  availability: "weekends",
  preferredTimeSlots: ["Morning"],
};

const completeProfileEmails = [
  ALL_STATES_PREVIEW_EMAIL,
  REJECTED_PREVIEW_EMAIL,
  "imane.s@example.com",
  "bilal.n@example.com",
  "hajar.l@example.com",
];

export function getVolunteerFormSample(email: string, city = ""): VolunteerProfileForm {
  const normalizedEmail = email.toLowerCase();
  if (normalizedEmail === NEEDS_INFO_PREVIEW_EMAIL) {
    return { ...needsInfoVolunteerForm, skills: [...needsInfoVolunteerForm.skills], languages: [...needsInfoVolunteerForm.languages], preferredCategories: [...needsInfoVolunteerForm.preferredCategories], preferredTimeSlots: [...needsInfoVolunteerForm.preferredTimeSlots] };
  }
  if (completeProfileEmails.includes(normalizedEmail)) return completeVolunteerForm(city || previewProfileDetails.city);
  return createEmptyVolunteerProfile(city);
}

export function getPreviewProfile(email: string): HelperProfile | undefined {
  const normalizedEmail = email.toLowerCase();
  const statusByEmail: Record<string, VolunteerProfileStatus> = {
    [ALL_STATES_PREVIEW_EMAIL]: "approved",
    [REJECTED_PREVIEW_EMAIL]: "rejected",
    [NEEDS_INFO_PREVIEW_EMAIL]: "need_info",
  };
  const volunteerStatus = statusByEmail[normalizedEmail];
  if (!volunteerStatus) return undefined;
  const volunteerProfileStatus: VolunteerSetupStatus = normalizedEmail === ALL_STATES_PREVIEW_EMAIL
    ? "approved"
    : normalizedEmail === NEEDS_INFO_PREVIEW_EMAIL || normalizedEmail === REJECTED_PREVIEW_EMAIL
      ? "changes_requested"
      : "not_started";
  return {
    ...previewProfileDetails,
    email: normalizedEmail,
    volunteerStatus,
    volunteerProfileStatus,
    volunteerReviewNote: normalizedEmail === REJECTED_PREVIEW_EMAIL
      ? "Please include availability for two consecutive days before requesting this volunteer category."
      : normalizedEmail === NEEDS_INFO_PREVIEW_EMAIL
        ? "Please add your city and emergency contact relationship before the review can continue."
        : "",
    volunteerForm: getVolunteerFormSample(normalizedEmail, previewProfileDetails.city),
  };
}

const previewDonationRecords: Omit<DonationRecord, "donorEmail">[] = [
  {
    id: "preview-d-1001",
    reference: "ATH-DEMO-1001",
    transactionRef: "DEMO-TXN-1001",
    receiptNumber: "DEMO-RCPT-1001",
    campaignId: "active-tangier-parcels",
    campaignTitle: "Weekly family parcels — Tangier",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 500,
    currency: "MAD",
    method: "card",
    status: "completed",
    date: "2026-12-08T14:20:00",
    receiptIssued: true,
  },
  {
    id: "preview-d-1002",
    reference: "ATH-DEMO-1002",
    transactionRef: "DEMO-TXN-1002",
    receiptNumber: "DEMO-RCPT-1002",
    campaignId: "closed-fes-mobile-clinic",
    campaignTitle: "Mobile health clinic — Fes",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 300,
    currency: "MAD",
    method: "wallet",
    status: "completed",
    date: "2026-11-18T10:15:00",
    receiptIssued: true,
  },
  {
    id: "preview-d-1003",
    reference: "ATH-DEMO-1003",
    transactionRef: "DEMO-TXN-1003",
    campaignId: "active-tangier-parcels",
    campaignTitle: "Weekly family parcels — Tangier",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 200,
    currency: "MAD",
    method: "bank",
    status: "completed",
    date: "2026-10-12T09:40:00",
    receiptIssued: true,
  },
  {
    id: "preview-d-1004",
    reference: "ATH-DEMO-1004",
    transactionRef: "DEMO-TXN-1004",
    campaignId: "cancelled-dakhla-shelter",
    campaignTitle: "Dakhla family shelter support",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 150,
    currency: "MAD",
    method: "cash",
    status: "completed",
    date: "2026-09-21T16:05:00",
    receiptIssued: true,
  },
  {
    id: "preview-d-1005",
    reference: "ATH-DEMO-1005",
    transactionRef: "DEMO-TXN-1005",
    campaignId: "active-tangier-parcels",
    campaignTitle: "Weekly family parcels — Tangier",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 250,
    currency: "MAD",
    method: "card",
    status: "pending",
    date: "2026-12-11T12:05:00",
    receiptIssued: false,
  },
  {
    id: "preview-d-1006",
    reference: "ATH-DEMO-1006",
    transactionRef: "DEMO-TXN-1006",
    campaignId: "closed-fes-mobile-clinic",
    campaignTitle: "Mobile health clinic — Fes",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 100,
    currency: "MAD",
    method: "wallet",
    status: "refunded",
    date: "2026-08-14T11:25:00",
    receiptIssued: false,
    refundedAt: "2026-08-18T15:00:00",
    refundReason: "Campaign contribution refunded",
  },
  {
    id: "preview-d-1007",
    reference: "ATH-DEMO-1007",
    transactionRef: "DEMO-TXN-1007",
    campaignId: "active-tangier-parcels",
    campaignTitle: "Weekly family parcels — Tangier",
    donorName: previewProfileDetails.fullName,
    donorCity: previewProfileDetails.city,
    amount: 75,
    currency: "MAD",
    method: "card",
    status: "failed",
    date: "2026-07-22T08:50:00",
    receiptIssued: false,
  },
];

export function getPreviewDonations(email: string): DonationRecord[] {
  const donorEmail = email.toLowerCase();
  return previewDonationRecords.map((donation) => ({ ...donation, donorEmail }));
}

export const allStatesPreviewParticipations: HelperParticipation[] = [
  {
    id: "preview-app-pending",
    campaignId: "volunteer-marrakech-mentors",
    campaignTitle: "Solar classroom mentors — Marrakech",
    sessionId: "preview-session-pending",
    sessionTitle: "Reading circle support",
    date: "2026-12-20T09:30:00",
    activityAt: "2026-12-10T11:15:00",
    location: "Tacheddirt school, Marrakech",
    status: "Pending",
    source: "sample",
  },
  {
    id: "preview-app-registered",
    campaignId: "volunteer-marrakech-mentors",
    campaignTitle: "Solar classroom mentors — Marrakech",
    sessionId: "preview-session-registered",
    sessionTitle: "Winter kit handover",
    date: "2027-01-10T08:30:00",
    activityAt: "2026-12-06T15:45:00",
    location: "Athar Marrakech hub",
    status: "Registered",
    source: "sample",
  },
  {
    id: "preview-app-attended",
    campaignId: "archived-agadir-orchards",
    campaignTitle: "Oasis orchard irrigation crew",
    sessionId: "preview-session-attended",
    sessionTitle: "Drip line installation",
    date: "2026-11-08T07:30:00",
    activityAt: "2026-11-08T12:00:00",
    location: "Souss oasis, Agadir",
    status: "Attended",
    source: "sample",
  },
  {
    id: "preview-app-rejected",
    campaignId: "volunteer-marrakech-mentors",
    campaignTitle: "Solar classroom mentors — Marrakech",
    sessionId: "preview-session-rejected",
    sessionTitle: "Reading circle orientation",
    date: "2026-11-01T09:30:00",
    activityAt: "2026-10-25T13:10:00",
    location: "Tacheddirt school, Marrakech",
    status: "Rejected",
    rejectionReason: "The session required two consecutive days of availability, which were not included in the submitted schedule.",
    source: "sample",
  },
  {
    id: "preview-app-cancelled",
    campaignId: "volunteer-marrakech-mentors",
    campaignTitle: "Solar classroom mentors — Marrakech",
    sessionId: "preview-session-cancelled",
    sessionTitle: "Community reading day",
    date: "2026-12-27T10:00:00",
    activityAt: "2026-12-09T08:00:00",
    location: "Marrakech community centre",
    status: "Cancelled",
    source: "sample",
  },
];
