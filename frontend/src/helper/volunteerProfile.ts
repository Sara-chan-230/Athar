export type VolunteerProfileStatus =
  | "not_started"
  | "in_progress"
  | "pending_review"
  | "approved"
  | "changes_requested";

export type VolunteerAvailability = "weekdays" | "weekends" | "both" | "";
export type YesNoAnswer = "yes" | "no" | "";

export interface VolunteerCertificateFile {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface VolunteerProfileForm {
  dateOfBirth: string;
  gender: string;
  city: string;
  address: string;
  profilePhoto: string;
  bloodType: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelationship: string;
  medicalConditions: string;
  allergies: string;
  accessibilityNeeds: string;
  skills: string[];
  otherSkills: string;
  hasVolunteerExperience: YesNoAnswer;
  experienceDescription: string;
  languages: string[];
  otherLanguages: string;
  certifications: VolunteerCertificateFile[];
  preferredCategories: string[];
  otherCategory: string;
  availability: VolunteerAvailability;
  preferredTimeSlots: string[];
  preferredLocations: string;
  maxTravelDistanceKm: string;
  hasTransportation: YesNoAnswer;
}

export interface VolunteerProfileSectionProgress {
  id: string;
  title: string;
  completed: number;
  total: number;
  missing: string[];
}

export interface VolunteerProfileProgress {
  percentage: number;
  completedFields: number;
  totalFields: number;
  completedSections: number;
  totalSections: number;
  missingFields: string[];
  sections: VolunteerProfileSectionProgress[];
  isComplete: boolean;
}

export const VOLUNTEER_PROFILE_STEPS = [
  "Personal information",
  "Health & emergency",
  "Skills & experience",
  "Preferences",
  "Review & confirmation",
] as const;

export const VOLUNTEER_SKILLS = [
  "First Aid",
  "Medical Assistance",
  "Teaching",
  "Logistics",
  "Transportation",
  "Communication",
  "Organization",
  "Cooking",
  "Translation",
  "IT Support",
  "Other",
];

export const VOLUNTEER_CATEGORIES = [
  "Food Distribution",
  "Medical Assistance",
  "Education",
  "Environmental Activities",
  "Logistics",
  "Community Support",
  "Emergency Assistance",
  "Other",
];

export const VOLUNTEER_LANGUAGES = ["Arabic", "Amazigh", "French", "English", "Spanish", "Other"];
export const VOLUNTEER_TIME_SLOTS = ["Morning", "Afternoon", "Evening"];
export const VOLUNTEER_BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

export function createEmptyVolunteerProfile(city = ""): VolunteerProfileForm {
  return {
    dateOfBirth: "",
    gender: "",
    city,
    address: "",
    profilePhoto: "",
    bloodType: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelationship: "",
    medicalConditions: "",
    allergies: "",
    accessibilityNeeds: "",
    skills: [],
    otherSkills: "",
    hasVolunteerExperience: "",
    experienceDescription: "",
    languages: [],
    otherLanguages: "",
    certifications: [],
    preferredCategories: [],
    otherCategory: "",
    availability: "",
    preferredTimeSlots: [],
    preferredLocations: "",
    maxTravelDistanceKm: "",
    hasTransportation: "",
  };
}

export function calculateAge(dateOfBirth: string, today = new Date()): number | null {
  if (!dateOfBirth) return null;
  const date = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date >= today) return null;
  let age = today.getFullYear() - date.getFullYear();
  const beforeBirthday = today.getMonth() < date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 ? age : null;
}

export function getVolunteerProfileProgress(form: VolunteerProfileForm): VolunteerProfileProgress {
  const age = calculateAge(form.dateOfBirth);
  const hasValidSkill = form.skills.some((skill) => skill !== "Other" || Boolean(form.otherSkills.trim()));
  const hasValidLanguage = form.languages.some((language) => language !== "Other") ||
    (form.languages.includes("Other") && Boolean(form.otherLanguages.trim()));
  const hasValidCategory = form.preferredCategories.some((category) => category !== "Other") ||
    (form.preferredCategories.includes("Other") && Boolean(form.otherCategory.trim()));
  const emergencyPhoneDigits = form.emergencyContactPhone.replace(/\D/g, "").length;
  const sections: VolunteerProfileSectionProgress[] = [
    {
      id: "personal",
      title: "Personal information",
      completed: Number(age !== null && age >= 18) + Number(Boolean(form.city.trim())),
      total: 2,
      missing: [
        ...(age === null || age < 18 ? ["Date of birth (18 or older)"] : []),
        ...(!form.city.trim() ? ["City"] : []),
      ],
    },
    {
      id: "emergency",
      title: "Health & emergency",
      completed: Number(Boolean(form.emergencyContactName.trim())) +
        Number(emergencyPhoneDigits >= 7 && emergencyPhoneDigits <= 15) +
        Number(Boolean(form.emergencyContactRelationship.trim())),
      total: 3,
      missing: [
        ...(!form.emergencyContactName.trim() ? ["Emergency contact name"] : []),
        ...(emergencyPhoneDigits < 7 || emergencyPhoneDigits > 15 ? ["Emergency contact phone (7–15 digits)"] : []),
        ...(!form.emergencyContactRelationship.trim() ? ["Emergency contact relationship"] : []),
      ],
    },
    {
      id: "skills",
      title: "Skills & experience",
      completed: Number(hasValidSkill) +
        Number(Boolean(form.hasVolunteerExperience)) +
        Number(hasValidLanguage),
      total: 3,
      missing: [
        ...(!hasValidSkill ? [form.skills.includes("Other") ? "Describe your other skill" : "At least one skill"] : []),
        ...(!form.hasVolunteerExperience ? ["Previous volunteering experience"] : []),
        ...(!hasValidLanguage ? [form.languages.includes("Other") ? "Specify your other language" : "At least one language"] : []),
      ],
    },
    {
      id: "preferences",
      title: "Volunteering preferences",
      completed: Number(hasValidCategory) +
        Number(Boolean(form.availability)) +
        Number(form.preferredTimeSlots.length > 0),
      total: 3,
      missing: [
        ...(!hasValidCategory ? [form.preferredCategories.includes("Other") ? "Specify your other category" : "Preferred volunteering category"] : []),
        ...(!form.availability ? ["Availability"] : []),
        ...(form.preferredTimeSlots.length === 0 ? ["Preferred time slot"] : []),
      ],
    },
  ];
  const totalFields = sections.reduce((total, section) => total + section.total, 0);
  const completedFields = sections.reduce((total, section) => total + section.completed, 0);
  const missingFields = sections.flatMap((section) => section.missing);
  return {
    percentage: Math.round((completedFields / totalFields) * 100),
    completedFields,
    totalFields,
    completedSections: sections.filter((section) => section.missing.length === 0).length,
    totalSections: sections.length,
    missingFields,
    sections,
    isComplete: missingFields.length === 0,
  };
}
