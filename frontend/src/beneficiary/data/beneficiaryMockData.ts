import type { AidRequest, Distribution } from "../../admin/types";
import { PREVIEW_BENEFICIARY_EMAIL, type AuthUser } from "../../services/authService";

export const BENEFICIARY_PREVIEW_EMAIL = PREVIEW_BENEFICIARY_EMAIL;
export const BENEFICIARY_PREVIEW_PASSWORD = "preview";

export type BeneficiaryVerificationStatus = "pending" | "approved" | "changes_requested";

export interface BeneficiaryProfile {
  fullName: string;
  email: string;
  photo?: string;
  phone: string;
  city: string;
  address: string;
  householdSize: number;
  situation: string;
  verificationStatus: BeneficiaryVerificationStatus;
  joinedAt: string;
}

export interface BeneficiaryNotification {
  id: string;
  title: string;
  message: string;
  at: string;
  read: boolean;
  route: string;
}

export const AID_CATEGORIES = [
  "Food",
  "Medical",
  "Education",
  "Housing",
  "Livelihood",
] as const;

export const BENEFICIARY_ASSISTANCE_OPTIONS: Record<(typeof AID_CATEGORIES)[number], string[]> = {
  Food: ["Food basket", "Infant supplies", "Food vouchers", "Other"],
  Medical: ["Medication", "Medical equipment", "Clinic transport", "Other"],
  Education: ["School supplies", "Uniforms", "Transport support", "Other"],
  Housing: ["Repair materials", "Temporary shelter", "Rent support", "Other"],
  Livelihood: ["Work equipment", "Training support", "Small business materials", "Other"],
};

interface AidSeed {
  id: string;
  reference: string;
  title: string;
  category: AidRequest["category"];
  assistanceType: string;
  requestedQuantity: string;
  amount: number;
  status: AidRequest["status"];
  submittedAt: string;
  summary: string;
  situation: string;
  whyNeeded: string;
  additionalInfo?: string;
  publicNote?: string;
  urgency: AidRequest["urgency"];
  docName: string;
  docType: AidRequest["documents"][number]["docType"];
  docFormat: AidRequest["documents"][number]["format"];
  docImage?: string;
  timeline: Array<{ status: AidRequest["status"]; at: string; label: string; note: string }>;
}

const aidSeeds: AidSeed[] = [
  {
    id: "beneficiary-aid-1001",
    reference: "REQ-26-1001",
    title: "Winter food support for household",
    category: "Food",
    assistanceType: "Monthly staple food basket",
    requestedQuantity: "1 monthly basket for 5 people",
    amount: 1250,
    status: "pending",
    submittedAt: "2026-12-10T09:30:00",
    summary: "Food staples while seasonal work is unavailable.",
    situation: "Our household has five members and our seasonal income has paused during the winter months.",
    whyNeeded: "A food basket would help cover basic meals until regular work resumes.",
    urgency: "high",
    docName: "Household-composition-certificate.pdf",
    docType: "Certificate",
    docFormat: "pdf",
    timeline: [{ status: "pending", at: "2026-12-10T09:30:00", label: "Request submitted", note: "Your request was received and added to the review queue." }],
  },
  {
    id: "beneficiary-aid-1002",
    reference: "REQ-26-0994",
    title: "School materials for two children",
    category: "Education",
    assistanceType: "School kits and bus passes",
    requestedQuantity: "2 school kits + 2 monthly bus passes",
    amount: 920,
    status: "in_review",
    submittedAt: "2026-12-04T11:10:00",
    summary: "School materials and transport support for two children.",
    situation: "Two children in our household need basic supplies and transport to attend school regularly.",
    whyNeeded: "The school commute and required materials are difficult to cover with current household income.",
    urgency: "standard",
    docName: "School-enrolment-proof.jpg",
    docType: "Certificate",
    docFormat: "image",
    docImage: "/images/education.jpg",
    timeline: [
      { status: "pending", at: "2026-12-04T11:10:00", label: "Request submitted", note: "Your request was received." },
      { status: "in_review", at: "2026-12-06T14:25:00", label: "Under review", note: "The team is checking the requested school materials and transport costs." },
    ],
  },
  {
    id: "beneficiary-aid-1003",
    reference: "REQ-26-0982",
    title: "Medical prescription and clinic travel",
    category: "Medical",
    assistanceType: "Prescription support and clinic transport",
    requestedQuantity: "One month of prescribed medication + 3 clinic trips",
    amount: 1780,
    status: "need_info",
    submittedAt: "2026-11-29T08:45:00",
    summary: "Help with prescribed medication and travel to follow-up visits.",
    situation: "A family member needs regular follow-up care and ongoing medication.",
    whyNeeded: "The current cost of the prescription and transport makes it difficult to attend the scheduled visits.",
    additionalInfo: "Please upload a current prescription with the clinic stamp.",
    publicNote: "Please add a current prescription with the clinic stamp so we can confirm the requested medication.",
    urgency: "high",
    docName: "Clinic-appointment-note.pdf",
    docType: "Medical",
    docFormat: "pdf",
    timeline: [
      { status: "pending", at: "2026-11-29T08:45:00", label: "Request submitted", note: "Your request was received." },
      { status: "in_review", at: "2026-11-30T10:20:00", label: "Under review", note: "The team began reviewing the medical assistance request." },
      { status: "need_info", at: "2026-12-02T15:40:00", label: "More information requested", note: "Please add a current prescription with the clinic stamp." },
    ],
  },
  {
    id: "beneficiary-aid-1004",
    reference: "REQ-26-0960",
    title: "Roof repair materials after heavy rain",
    category: "Housing",
    assistanceType: "Roof waterproofing materials",
    requestedQuantity: "Waterproof sheeting and timber for 2 rooms",
    amount: 3100,
    status: "approved",
    submittedAt: "2026-11-18T16:05:00",
    summary: "Weatherproofing materials to repair a damaged roof.",
    situation: "Heavy rain damaged part of our roof and water is entering two rooms.",
    whyNeeded: "Repairing the roof will make the sleeping area safe before the next rainy period.",
    urgency: "critical",
    docName: "Roof-damage-evidence.jpg",
    docType: "Evidence Photo",
    docFormat: "image",
    docImage: "/images/life.jpg",
    timeline: [
      { status: "pending", at: "2026-11-18T16:05:00", label: "Request submitted", note: "Your request was received." },
      { status: "in_review", at: "2026-11-19T13:15:00", label: "Under review", note: "The submitted estimate is being checked." },
      { status: "approved", at: "2026-11-21T09:00:00", label: "Request approved", note: "Your request is approved. The distribution team will contact you about scheduling." },
    ],
  },
  {
    id: "beneficiary-aid-1005",
    reference: "REQ-26-0938",
    title: "Small tailoring equipment request",
    category: "Livelihood",
    assistanceType: "Home tailoring equipment",
    requestedQuantity: "1 sewing machine and starter materials",
    amount: 4200,
    status: "rejected",
    submittedAt: "2026-10-25T13:20:00",
    summary: "Equipment to restart home-based tailoring work.",
    situation: "Our household has relied on sewing work, but the main machine stopped working.",
    whyNeeded: "A replacement would help restart small tailoring orders from home.",
    publicNote: "The current programme cannot fund equipment purchases this cycle. You may reapply when the livelihood programme reopens.",
    urgency: "standard",
    docName: "Equipment-estimate.pdf",
    docType: "Financial",
    docFormat: "pdf",
    timeline: [
      { status: "pending", at: "2026-10-25T13:20:00", label: "Request submitted", note: "Your request was received." },
      { status: "rejected", at: "2026-10-29T12:15:00", label: "Request not approved", note: "The current programme cannot fund equipment purchases this cycle. You may reapply when the livelihood programme reopens." },
    ],
  },
  {
    id: "beneficiary-aid-1006",
    reference: "REQ-26-0877",
    title: "Winter clothing and blankets",
    category: "Food",
    assistanceType: "Winter clothing and household essentials",
    requestedQuantity: "3 blankets, 2 coats, and warm clothing",
    amount: 1450,
    status: "fulfilled",
    submittedAt: "2026-09-11T10:00:00",
    summary: "Warm household essentials for the colder months.",
    situation: "Our family needed warm bedding and clothing for the children before winter.",
    whyNeeded: "These items helped the household stay warm during the cold season.",
    urgency: "high",
    docName: "Household-registration.pdf",
    docType: "Identity",
    docFormat: "pdf",
    timeline: [
      { status: "pending", at: "2026-09-11T10:00:00", label: "Request submitted", note: "Your request was received." },
      { status: "approved", at: "2026-09-13T14:10:00", label: "Request approved", note: "Your winter essentials request was approved." },
      { status: "fulfilled", at: "2026-09-18T16:30:00", label: "Assistance completed", note: "The assistance was delivered and confirmed." },
    ],
  },
];

export function getBeneficiaryPreviewProfile(user: AuthUser): BeneficiaryProfile {
  if (user.email.toLowerCase() === BENEFICIARY_PREVIEW_EMAIL) {
    return {
      fullName: "Amina El Idrissi",
      email: user.email,
      phone: "+212 661-204-783",
      city: "Fès",
      address: "Hay Saada, Rue 8, Fès",
      householdSize: 5,
      situation: "Seasonal household income with school-age children.",
      verificationStatus: "approved",
      joinedAt: "2026-03-14",
    };
  }
  return {
    fullName: user.full_name,
    email: user.email,
    phone: "",
    city: user.city,
    address: "",
    householdSize: 1,
    situation: "",
    verificationStatus: "pending",
    joinedAt: new Date().toISOString().slice(0, 10),
  };
}

export function getBeneficiaryPreviewRequests(email: string): AidRequest[] {
  if (email.toLowerCase() !== BENEFICIARY_PREVIEW_EMAIL) return [];
  return aidSeeds.map((seed) => ({
    id: seed.id,
    reference: seed.reference,
    title: seed.title,
    beneficiary: "Amina El Idrissi",
    beneficiaryEmail: email,
    beneficiaryPhone: "+212 661-204-783",
    household: 5,
    city: "Fès",
    address: "Hay Saada, Rue 8, Fès",
    registeredAt: "2026-03-14",
    verificationStatus: "verified",
    nationalIdMasked: "AB •••• 36",
    category: seed.category,
    assistanceType: seed.assistanceType,
    requestedQuantity: seed.requestedQuantity,
    affectedPeople: 5,
    amount: seed.amount,
    urgency: seed.urgency,
    status: seed.status,
    submittedAt: seed.submittedAt,
    summary: seed.summary,
    situation: seed.situation,
    whyNeeded: seed.whyNeeded,
    additionalInfo: seed.additionalInfo,
    documents: [{
      id: `${seed.id}-document`,
      name: seed.docName,
      docType: seed.docType,
      format: seed.docFormat,
      uploadedAt: seed.submittedAt,
      size: seed.docFormat === "image" ? "740 KB" : "520 KB",
      verified: seed.status !== "need_info",
      previewUrl: seed.docImage,
      notes: "",
    }],
    decisionHistory: seed.timeline.map((entry, index) => ({
      id: `${seed.id}-history-${index}`,
      previousStatus: index === 0 ? entry.status : seed.timeline[index - 1].status,
      newStatus: entry.status,
      admin: "Athar review team",
      at: entry.at,
      decision: entry.label,
      note: entry.note,
    })),
  }));
}

export const beneficiaryPreviewDistributions: Distribution[] = [
  {
    id: "beneficiary-distribution-501",
    reference: "DIST-26-0501",
    title: "Roof repair materials delivery",
    region: "Fès-Meknès",
    location: "Hay Saada, Fès",
    campaignTitle: "Emergency household support",
    linkedRequestRef: "REQ-26-0960",
    beneficiaryName: "Amina El Idrissi",
    items: "Waterproof sheeting, timber, repair kit",
    quantity: 3,
    beneficiaries: 5,
    status: "assigned",
    progressPct: 35,
    coordinator: "Salma R.",
    distributorId: "u-14",
    distributorName: "Mounia Tazi",
    plannedFor: "2026-12-18",
    note: "Please keep the access lane clear for the delivery vehicle.",
    timeline: [
      { id: "dist-501-1", label: "Assistance approved", at: "2026-11-21T09:00:00", by: "Athar review team" },
      { id: "dist-501-2", label: "Items prepared", at: "2026-12-10T12:15:00", by: "Fès distribution hub" },
      { id: "dist-501-3", label: "Delivery assigned", at: "2026-12-11T15:30:00", by: "Athar distribution team" },
    ],
  },
  {
    id: "beneficiary-distribution-502",
    reference: "DIST-26-0428",
    title: "Winter essentials handover",
    region: "Fès-Meknès",
    location: "Fès Central Hub",
    campaignTitle: "Winter essentials",
    linkedRequestRef: "REQ-26-0877",
    beneficiaryName: "Amina El Idrissi",
    items: "Blankets, warm coats, winter clothing",
    quantity: 8,
    beneficiaries: 5,
    status: "verified",
    progressPct: 100,
    coordinator: "Younes B.",
    distributorId: "u-14",
    distributorName: "Mounia Tazi",
    plannedFor: "2026-09-18",
    deliveryConfirmation: "Handover confirmed by household representative on 18 September 2026.",
    timeline: [
      { id: "dist-502-1", label: "Assistance approved", at: "2026-09-13T14:10:00", by: "Athar review team" },
      { id: "dist-502-2", label: "Items prepared", at: "2026-09-16T10:00:00", by: "Fès distribution hub" },
      { id: "dist-502-3", label: "Delivered", at: "2026-09-18T15:50:00", by: "Mounia Tazi" },
      { id: "dist-502-4", label: "Delivery verified", at: "2026-09-18T16:30:00", by: "Athar distribution team" },
    ],
  },
];

export function getBeneficiaryPreviewDistributions(email: string): Distribution[] {
  return email.toLowerCase() === BENEFICIARY_PREVIEW_EMAIL
    ? beneficiaryPreviewDistributions
    : [];
}

export function getBeneficiaryPreviewNotifications(email: string): BeneficiaryNotification[] {
  if (email.toLowerCase() !== BENEFICIARY_PREVIEW_EMAIL) return [];
  return [
    { id: "bn-1", title: "Your request is under review", message: "REQ-26-0994 is being reviewed by the Athar team.", at: "2026-12-06T14:25:00", read: false, route: "/beneficiary/requests?request=beneficiary-aid-1002" },
    { id: "bn-2", title: "Additional information needed", message: "Please add a current clinic-stamped prescription to REQ-26-0982.", at: "2026-12-02T15:40:00", read: false, route: "/beneficiary/requests?request=beneficiary-aid-1003" },
    { id: "bn-3", title: "Delivery scheduled", message: "DIST-26-0501 is assigned and planned for 18 December.", at: "2026-12-11T15:30:00", read: true, route: "/beneficiary/distributions?distribution=beneficiary-distribution-501" },
    { id: "bn-4", title: "Winter essentials delivered", message: "Your assistance handover was completed on 18 September.", at: "2026-09-18T16:30:00", read: true, route: "/beneficiary/distributions?distribution=beneficiary-distribution-502" },
  ];
}
