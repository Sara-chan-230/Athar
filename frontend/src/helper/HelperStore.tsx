import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ApplicationStatus, DonationRecord } from "../admin/types";
import { fetchLiveAtlasCampaigns, type AtlasCampaign, type AtlasSession } from "../services/atlasService";
import { getAuthUser, persistAuthUser, type AuthUser } from "../services/authService";
import { API_BASE_URL, apiRequest, fetchPlatformMeta, publicStorageUrl } from "../services/apiClient";
import {
  getVolunteerProfileProgress,
  type VolunteerCertificateFile,
  type VolunteerProfileForm,
  type VolunteerProfileProgress,
  type VolunteerProfileStatus as VolunteerSetupStatus,
} from "./volunteerProfile";

export type HelperParticipationStatus = "Pending" | "Registered" | "Attended" | "Cancelled" | "Rejected";

export interface HelperProfile {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  bio: string;
  photo?: string;
  skills: string[];
  availability: string;
  volunteerStatus: ApplicationStatus | "need_info" | null;
  volunteerProfileStatus: VolunteerSetupStatus;
  volunteerReviewNote: string;
  volunteerForm: VolunteerProfileForm;
}

export interface HelperParticipation {
  id: string;
  campaignId: string;
  campaignTitle: string;
  sessionId: string;
  sessionTitle: string;
  date: string;
  activityAt: string;
  location: string;
  status: HelperParticipationStatus;
  rejectionReason?: string;
  source: "server" | "sample" | "local";
}

export interface HelperActivity {
  id: string;
  type: "Donation" | "Volunteering";
  title: string;
  detail: string;
  at: string;
}

export interface HelperNotification {
  id: string;
  title: string;
  message: string;
  route: string;
  createdAt: string;
  isRead: boolean;
}

interface HelperToast {
  id: number;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}

interface HelperCity {
  id: number;
  name: string;
}

interface HelperContextValue {
  profile: HelperProfile;
  volunteerProgress: VolunteerProfileProgress;
  donations: DonationRecord[];
  participations: HelperParticipation[];
  campaigns: AtlasCampaign[];
  activities: HelperActivity[];
  notifications: HelperNotification[];
  cities: HelperCity[];
  demoData: boolean;
  isLoading: boolean;
  loadError: string;
  toast: HelperToast | null;
  saveProfile: (patch: Partial<HelperProfile>) => Promise<boolean>;
  saveVolunteerDraft: (form: VolunteerProfileForm, silent?: boolean) => Promise<boolean>;
  submitVolunteerProfile: (form: VolunteerProfileForm, confirmed: boolean) => Promise<boolean>;
  registerForSession: (campaign: AtlasCampaign, session: AtlasSession) => Promise<boolean>;
  cancelParticipation: (id: string) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<boolean>;
  markAllNotificationsRead: () => Promise<boolean>;
  notify: (tone: HelperToast["tone"], title: string, message?: string) => void;
}

const HelperContext = createContext<HelperContextValue | null>(null);

interface BackendProfile {
  user?: {
    name?: string;
    email?: string;
    phone?: string | null;
    avatar_path?: string | null;
    city?: { id?: number; name?: string } | null;
  };
  helper_profile?: { bio?: string | null } | null;
  volunteer_profile?: {
    id?: number;
    status?: string;
    date_of_birth?: string | null;
    gender?: string | null;
    city?: { id?: number; name?: string } | null;
    address?: string | null;
    photo_path?: string | null;
    blood_type?: string | null;
    emergency_contact_name?: string | null;
    emergency_contact_phone?: string | null;
    emergency_contact_relationship?: string | null;
    medical_conditions?: string | null;
    allergies?: string | null;
    accessibility_needs?: string | null;
    has_experience?: boolean;
    experience_description?: string | null;
    availability?: string | null;
    preferred_time_slots?: string[] | null;
    preferred_locations?: string | null;
    preferred_categories?: string[] | null;
    other_category?: string | null;
    language_preferences?: string[] | null;
    other_skill?: string | null;
    other_language?: string | null;
    max_travel_distance_km?: number | null;
    has_transportation?: boolean;
    skills?: Array<{ name: string }>;
    languages?: Array<{ name: string }>;
    certificates?: Array<{ id: number; original_name: string; mime_type: string; file_size: number }>;
    status_histories?: Array<{ note?: string | null }>;
  } | null;
}

interface BackendDonation {
  id: number;
  reference: string;
  transaction_reference?: string | null;
  receipt_number?: string | null;
  campaign_id: number;
  campaign?: { title?: string } | null;
  donor_name: string;
  donor_email: string;
  donor_phone?: string | null;
  donor_city?: string | null;
  is_anonymous?: boolean;
  message?: string | null;
  amount: string | number;
  currency: string;
  method: string;
  status: string;
  submitted_at: string;
  receipt_issued_at?: string | null;
  refunded_at?: string | null;
}

interface BackendParticipation {
  id: number;
  status: string;
  attendance_status?: string;
  motivation?: string | null;
  rejection_reason?: string | null;
  applied_at: string;
  session?: {
    id: number;
    title: string;
    location?: string;
    city?: { name?: string } | null;
    starts_at: string;
    campaign?: { id?: number; title?: string } | null;
  } | null;
}

interface BackendNotification {
  id: string;
  data?: {
    title?: string;
    message?: string;
    route?: string;
  };
  read_at?: string | null;
  created_at: string;
}

const EMPTY_FORM: VolunteerProfileForm = {
  dateOfBirth: "",
  gender: "",
  city: "",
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

function profileStatus(value: string | undefined): VolunteerSetupStatus {
  if (value === "approved") return "approved";
  if (value === "pending_review" || value === "pending") return "pending_review";
  if (value === "changes_requested" || value === "rejected" || value === "need_info") return "changes_requested";
  if (value === "in_progress") return "in_progress";
  return "not_started";
}

function legacyVolunteerStatus(value: VolunteerSetupStatus): ApplicationStatus | "need_info" | null {
  if (value === "approved") return "approved";
  if (value === "pending_review") return "pending";
  if (value === "changes_requested") return "need_info";
  return null;
}

function formatAvailability(value: string | null | undefined): string {
  if (value === "both") return "Weekdays & weekends";
  if (!value) return "";
  return value[0].toUpperCase() + value.slice(1);
}

function mapProfile(user: AuthUser, data: BackendProfile, cities: HelperCity[]): HelperProfile {
  const account = data.user;
  const volunteer = data.volunteer_profile;
  const status = profileStatus(volunteer?.status);
  const city = volunteer?.city?.name ?? account?.city?.name ?? user.city ?? "";
  const form: VolunteerProfileForm = {
    ...EMPTY_FORM,
    dateOfBirth: volunteer?.date_of_birth?.slice(0, 10) ?? "",
    gender: volunteer?.gender && !/^non[\s-]?binary$/i.test(volunteer.gender) ? volunteer.gender : "",
    city,
    address: volunteer?.address ?? "",
    profilePhoto: publicStorageUrl(volunteer?.photo_path) ?? "",
    bloodType: volunteer?.blood_type ?? "",
    emergencyContactName: volunteer?.emergency_contact_name ?? "",
    emergencyContactPhone: volunteer?.emergency_contact_phone ?? "",
    emergencyContactRelationship: volunteer?.emergency_contact_relationship ?? "",
    medicalConditions: volunteer?.medical_conditions ?? "",
    allergies: volunteer?.allergies ?? "",
    accessibilityNeeds: volunteer?.accessibility_needs ?? "",
    skills: (volunteer?.skills ?? []).map((skill) => skill.name).concat(volunteer?.other_skill ? ["Other"] : []),
    otherSkills: volunteer?.other_skill ?? "",
    hasVolunteerExperience: volunteer?.has_experience === undefined ? "" : volunteer.has_experience ? "yes" : "no",
    experienceDescription: volunteer?.experience_description ?? "",
    languages: (volunteer?.languages ?? []).map((language) => language.name).concat(volunteer?.other_language ? ["Other"] : []),
    otherLanguages: volunteer?.other_language ?? "",
    certifications: (volunteer?.certificates ?? []).map((certificate): VolunteerCertificateFile & { id?: number } => ({
      id: certificate.id,
      name: certificate.original_name,
      type: certificate.mime_type,
      size: certificate.file_size,
      dataUrl: `${API_BASE_URL}/api/profile/volunteer/certificates/${certificate.id}/download`,
    })),
    preferredCategories: (volunteer?.preferred_categories ?? []).concat(volunteer?.other_category ? ["Other"] : []),
    otherCategory: volunteer?.other_category ?? "",
    availability: (volunteer?.availability as VolunteerProfileForm["availability"]) ?? "",
    preferredTimeSlots: volunteer?.preferred_time_slots ?? [],
    preferredLocations: volunteer?.preferred_locations ?? "",
    maxTravelDistanceKm: volunteer?.max_travel_distance_km == null ? "" : String(volunteer.max_travel_distance_km),
    hasTransportation: volunteer?.has_transportation === undefined ? "" : volunteer.has_transportation ? "yes" : "no",
  };
  const reviewNote = volunteer?.status_histories?.find((history) => history.note)?.note ?? "";

  return {
    fullName: account?.name ?? user.full_name,
    email: account?.email ?? user.email,
    phone: account?.phone ?? user.phone ?? "",
    city: account?.city?.name ?? user.city ?? "",
    bio: data.helper_profile?.bio ?? "",
    photo: publicStorageUrl(account?.avatar_path),
    skills: form.skills.filter((skill) => skill !== "Other").concat(form.otherSkills ? [form.otherSkills] : []),
    availability: formatAvailability(form.availability),
    volunteerStatus: legacyVolunteerStatus(status),
    volunteerProfileStatus: status,
    volunteerReviewNote: reviewNote,
    volunteerForm: { ...form, city: form.city || cities.find((item) => item.name === city)?.name || city },
  };
}

function mapDonation(donation: BackendDonation): DonationRecord {
  const methods = ["card", "bank", "cash", "wallet", "demo"];
  const statuses = ["completed", "pending", "refunded", "failed", "demo"];
  if (!methods.includes(donation.method) || !statuses.includes(donation.status) || donation.currency !== "MAD") {
    throw new Error(`Donation ${donation.reference} contains unsupported account data.`);
  }
  return {
    id: String(donation.id),
    reference: donation.reference,
    transactionRef: donation.transaction_reference ?? "",
    receiptNumber: donation.receipt_number ?? undefined,
    campaignId: String(donation.campaign_id),
    campaignTitle: donation.campaign?.title ?? "Athar campaign",
    donorName: donation.donor_name,
    donorEmail: donation.donor_email,
    donorPhone: donation.donor_phone ?? undefined,
    donorCity: donation.donor_city ?? undefined,
    isAnonymous: donation.is_anonymous,
    message: donation.message ?? undefined,
    amount: Number(donation.amount),
    currency: "MAD",
    method: donation.method as DonationRecord["method"],
    status: donation.status as DonationRecord["status"],
    date: donation.submitted_at,
    receiptIssued: Boolean(donation.receipt_issued_at),
    refundedAt: donation.refunded_at ?? undefined,
  };
}

function mapParticipation(item: BackendParticipation): HelperParticipation {
  const status: HelperParticipationStatus = item.status === "cancelled"
    ? "Cancelled"
    : item.status === "rejected"
      ? "Rejected"
      : item.attendance_status === "attended"
        ? "Attended"
        : item.status === "approved" ? "Registered" : "Pending";
  const session = item.session;
  return {
    id: String(item.id),
    campaignId: String(session?.campaign?.id ?? ""),
    campaignTitle: session?.campaign?.title ?? "Volunteering campaign",
    sessionId: String(session?.id ?? ""),
    sessionTitle: session?.title ?? "Volunteer session",
    date: session?.starts_at ?? item.applied_at,
    activityAt: item.applied_at,
    location: [session?.city?.name, session?.location].filter(Boolean).join(" · "),
    status,
    rejectionReason: item.rejection_reason ?? undefined,
    source: "server",
  };
}

function mapNotification(item: BackendNotification): HelperNotification {
  return {
    id: item.id,
    title: item.data?.title ?? "Athar update",
    message: item.data?.message ?? "",
    route: item.data?.route?.startsWith("/helper") ? item.data.route : "/helper",
    createdAt: item.created_at,
    isRead: Boolean(item.read_at),
  };
}

function fileFromDataUrl(dataUrl: string, name: string): File {
  const [metadata, encoded] = dataUrl.split(",");
  const mimeType = /^data:([^;]+);base64$/.exec(metadata)?.[1];
  if (!mimeType || !encoded) throw new Error(`Could not prepare ${name} for upload.`);
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new File([bytes], name, { type: mimeType });
}

function cityIdForName(city: string, cities: HelperCity[]): number | null {
  if (!city.trim()) return null;
  return cities.find((item) => item.name.toLowerCase() === city.trim().toLowerCase())?.id ?? null;
}

function volunteerPayload(form: VolunteerProfileForm, cityId: number | null, submit: boolean) {
  const payload: Record<string, unknown> = {
    submit,
    date_of_birth: form.dateOfBirth || null,
    gender: form.gender || null,
    city: form.city.trim() || null,
    city_id: cityId,
    address: form.address || null,
    blood_type: form.bloodType || null,
    emergency_contact_name: form.emergencyContactName || null,
    emergency_contact_phone: form.emergencyContactPhone || null,
    emergency_contact_relationship: form.emergencyContactRelationship || null,
    medical_conditions: form.medicalConditions || null,
    allergies: form.allergies || null,
    accessibility_needs: form.accessibilityNeeds || null,
    experience_description: form.experienceDescription || null,
    availability: form.availability || null,
    preferred_time_slots: form.preferredTimeSlots,
    preferred_locations: form.preferredLocations || null,
    preferred_categories: form.preferredCategories,
    other_category: form.preferredCategories.includes("Other") ? form.otherCategory || null : null,
    languages: form.languages,
    skills: form.skills,
    other_skill: form.skills.includes("Other") ? form.otherSkills || null : null,
    other_language: form.languages.includes("Other") ? form.otherLanguages || null : null,
    max_travel_distance_km: form.maxTravelDistanceKm ? Number(form.maxTravelDistanceKm) : null,
  };
  if (form.hasVolunteerExperience) payload.has_experience = form.hasVolunteerExperience === "yes";
  if (form.hasTransportation) payload.has_transportation = form.hasTransportation === "yes";
  return payload;
}

export function HelperProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  const [profile, setProfile] = useState<HelperProfile>(() => ({
    fullName: user.full_name,
    email: user.email,
    phone: user.phone ?? "",
    city: user.city ?? "",
    bio: "",
    skills: [],
    availability: "",
    volunteerStatus: null,
    volunteerProfileStatus: "not_started",
    volunteerReviewNote: "",
    volunteerForm: { ...EMPTY_FORM, city: user.city ?? "" },
  }));
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [participations, setParticipations] = useState<HelperParticipation[]>([]);
  const [campaigns, setCampaigns] = useState<AtlasCampaign[]>([]);
  const [notifications, setNotifications] = useState<HelperNotification[]>([]);
  const [cities, setCities] = useState<HelperCity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<HelperToast | null>(null);

  const notify = useCallback((tone: HelperToast["tone"], title: string, message?: string) => {
    setToast({ id: Date.now(), tone, title, message });
  }, []);

  const loadParticipations = useCallback(async () => {
    const rows = await apiRequest<BackendParticipation[]>("/api/helper/participations");
    if (!Array.isArray(rows)) throw new Error("The participation service returned an invalid response.");
    setParticipations(rows.map(mapParticipation));
  }, []);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    const results = await Promise.allSettled([
      apiRequest<BackendProfile>("/api/profile"),
      apiRequest<BackendDonation[]>("/api/helper/donations"),
      apiRequest<BackendParticipation[]>("/api/helper/participations"),
      fetchLiveAtlasCampaigns(false),
      fetchPlatformMeta(),
      apiRequest<{ notifications: BackendNotification[] }>("/api/notifications"),
    ]);
    const errors: string[] = [];
    const [profileResult, donationResult, participationResult, campaignResult, metaResult, notificationResult] = results;
    if (profileResult.status === "fulfilled") {
      if (metaResult.status === "fulfilled") {
        const nextCities = metaResult.value.cities.map(({ id, name }) => ({ id, name }));
        setCities(nextCities);
        setProfile(mapProfile(user, profileResult.value, nextCities));
      } else {
        setProfile(mapProfile(user, profileResult.value, []));
      }
    } else errors.push(profileResult.reason instanceof Error ? profileResult.reason.message : "Could not load your profile.");

    if (donationResult.status === "fulfilled") {
      if (!Array.isArray(donationResult.value)) errors.push("The donation service returned an invalid response.");
      else {
        try {
          setDonations(donationResult.value.map(mapDonation));
        } catch (error) {
          errors.push(error instanceof Error ? error.message : "Could not read your donations.");
        }
      }
    } else errors.push(donationResult.reason instanceof Error ? donationResult.reason.message : "Could not load your donations.");

    if (participationResult.status === "fulfilled") {
      if (!Array.isArray(participationResult.value)) errors.push("The participation service returned an invalid response.");
      else setParticipations(participationResult.value.map(mapParticipation));
    } else errors.push(participationResult.reason instanceof Error ? participationResult.reason.message : "Could not load your volunteering activity.");

    if (campaignResult.status === "fulfilled") setCampaigns(campaignResult.value);
    else errors.push(campaignResult.reason instanceof Error ? campaignResult.reason.message : "Could not load campaigns.");

    if (metaResult.status === "rejected") errors.push(metaResult.reason instanceof Error ? metaResult.reason.message : "Could not load city options.");

    if (notificationResult.status === "fulfilled") {
      if (!Array.isArray(notificationResult.value.notifications)) errors.push("The notification service returned an invalid response.");
      else setNotifications(notificationResult.value.notifications.map(mapNotification));
    } else errors.push(notificationResult.reason instanceof Error ? notificationResult.reason.message : "Could not load your notifications.");

    const message = errors.join(" ");
    setLoadError(message);
    if (message) notify("error", "Some helper data could not be loaded", message);
    setIsLoading(false);
  }, [notify, user]);

  useEffect(() => {
    let active = true;
    void loadDashboard().catch((error: unknown) => {
      if (!active) return;
      const message = error instanceof Error ? error.message : "Could not load helper data.";
      setLoadError(message);
      setIsLoading(false);
      notify("error", "Could not load helper dashboard", message);
    });
    return () => { active = false; };
  }, [loadDashboard, notify]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const refreshProfile = useCallback(async (formOverride?: VolunteerProfileForm) => {
    const data = await apiRequest<BackendProfile>("/api/profile");
    const next = mapProfile(user, data, cities);
    if (data.user?.avatar_path !== undefined) {
      const authUser = getAuthUser();
      if (authUser && authUser.avatar_path !== data.user.avatar_path) {
        persistAuthUser({ ...authUser, avatar_path: data.user.avatar_path }, true);
      }
    }
    if (formOverride) {
      next.volunteerForm = formOverride;
      next.city = data.user?.city?.name ?? next.city;
      next.skills = formOverride.skills.filter((skill) => skill !== "Other")
        .concat(formOverride.otherSkills ? [formOverride.otherSkills] : []);
      next.availability = formatAvailability(formOverride.availability);
    }
    setProfile(next);
  }, [cities, user]);

  const saveProfile = useCallback(async (patch: Partial<HelperProfile>) => {
    try {
      const city = patch.city ?? profile.city;
      const cityId = cityIdForName(city, cities);
      if (city.trim() && cityId === null) {
        throw new Error("Choose a city listed by Athar before saving your profile.");
      }
      await apiRequest("/api/profile", {
        method: "PATCH",
        body: {
          name: patch.fullName?.trim() ?? profile.fullName,
          email: patch.email?.trim() ?? profile.email,
          phone: patch.phone?.trim() ?? profile.phone,
          city_id: cityId,
        },
      });
      await apiRequest("/api/profile/helper", {
        method: "PUT",
        body: { bio: patch.bio?.trim() ?? profile.bio },
      });
      if (patch.photo?.startsWith("data:image/")) {
        const formData = new FormData();
        formData.append("avatar", fileFromDataUrl(patch.photo, "profile-photo"));
        await apiRequest("/api/profile/avatar", { method: "POST", body: formData });
      }
      await refreshProfile();
      notify("success", "Profile updated", "Your changes are saved to your Athar account.");
      return true;
    } catch (error) {
      notify("error", "Could not save profile", error instanceof Error ? error.message : "Please try again.");
      return false;
    }
  }, [cities, notify, profile, refreshProfile]);

  const persistVolunteerProfile = useCallback(async (
    form: VolunteerProfileForm,
    submit: boolean,
    silent: boolean,
  ): Promise<boolean> => {
    try {
      const cityId = cityIdForName(form.city, cities);
      const previousCertificates = profile.volunteerForm.certifications as Array<VolunteerCertificateFile & { id?: number }>;
      const nextCertificates = form.certifications as Array<VolunteerCertificateFile & { id?: number }>;
      const keptIds = new Set(nextCertificates.flatMap((certificate) => certificate.id ? [certificate.id] : []));

      const payload = volunteerPayload(form, cityId, submit);
      const data = await apiRequest<BackendProfile["volunteer_profile"]>("/api/profile/volunteer", {
        method: "PUT",
        body: payload,
      });

      const savedCertificates = [...form.certifications] as Array<VolunteerCertificateFile & { id?: number }>;
      let savedForm = { ...form, certifications: savedCertificates };
      if (form.profilePhoto.startsWith("data:image/")) {
        const photoData = new FormData();
        photoData.append("photo", fileFromDataUrl(form.profilePhoto, "volunteer-photo"));
        const uploaded = await apiRequest<{ photo_path?: string }>("/api/profile/volunteer/photo", {
          method: "POST",
          body: photoData,
        });
        savedForm.profilePhoto = publicStorageUrl(uploaded.photo_path) ?? form.profilePhoto;
      }

      for (let index = 0; index < savedForm.certifications.length; index += 1) {
        const certificate = savedForm.certifications[index] as VolunteerCertificateFile & { id?: number };
        if (certificate.id || !certificate.dataUrl) continue;
        const formData = new FormData();
        formData.append("certificate", fileFromDataUrl(certificate.dataUrl, certificate.name));
        const uploaded = await apiRequest<{ id: number }>("/api/profile/volunteer/certificates", {
          method: "POST",
          body: formData,
        });
        savedForm.certifications[index] = { ...certificate, id: uploaded.id };
      }

      await Promise.all(previousCertificates
        .filter((certificate) => certificate.id && !keptIds.has(certificate.id))
        .map((certificate) => apiRequest(`/api/profile/volunteer/certificates/${certificate.id}`, { method: "DELETE" })));

      if (!data) throw new Error("The volunteer profile service returned an invalid response.");
      await refreshProfile(savedForm);
      if (!silent) notify("success", submit ? "Volunteer profile submitted" : "Progress saved", submit
        ? "Your profile is now pending admin review."
        : "Your volunteer profile draft is saved to your Athar account.");
      return true;
    } catch (error) {
      notify("error", submit ? "Could not submit volunteer profile" : "Could not save volunteer profile", error instanceof Error ? error.message : "Please try again.");
      return false;
    }
  }, [cities, notify, profile.volunteerForm.certifications, refreshProfile]);

  const saveVolunteerDraft = useCallback((form: VolunteerProfileForm, silent = false) => (
    persistVolunteerProfile(form, false, silent)
  ), [persistVolunteerProfile]);

  const submitVolunteerProfile = useCallback(async (form: VolunteerProfileForm, confirmed: boolean) => {
    const progress = getVolunteerProfileProgress(form);
    if (!progress.isComplete) {
      notify("error", "Volunteer profile is incomplete", `Complete the required fields: ${progress.missingFields.slice(0, 3).join(", ")}.`);
      return false;
    }
    if (!confirmed) {
      notify("error", "Confirmation required", "Confirm that your information is accurate before submitting.");
      return false;
    }
    return persistVolunteerProfile(form, true, false);
  }, [notify, persistVolunteerProfile]);

  const registerForSession = useCallback(async (campaign: AtlasCampaign, session: AtlasSession) => {
    if (profile.volunteerProfileStatus !== "approved") {
      const message = profile.volunteerProfileStatus === "pending_review"
        ? "Your volunteer profile is awaiting admin review. You can request sessions after it is approved."
        : "Complete and submit your volunteer profile before requesting a session.";
      notify("info", "Volunteer profile approval required", message);
      return false;
    }
    try {
      await apiRequest("/api/volunteers", {
        method: "POST",
        body: { campaignId: campaign.id, sessionId: session.id },
      });
      await loadParticipations();
      notify("success", "Session request submitted", "Your request is now recorded in your Athar account.");
      return true;
    } catch (error) {
      notify("error", "Could not request this session", error instanceof Error ? error.message : "Please try again.");
      return false;
    }
  }, [loadParticipations, notify, profile.volunteerProfileStatus]);

  const cancelParticipation = useCallback(async (id: string) => {
    try {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) throw new Error("This participation has an invalid identifier.");
      await apiRequest(`/api/helper/participations/${numericId}`, { method: "DELETE" });
      await loadParticipations();
      notify("success", "Participation cancelled", "The cancellation is saved to your Athar account.");
      return true;
    } catch (error) {
      notify("error", "Could not cancel participation", error instanceof Error ? error.message : "Please try again.");
      return false;
    }
  }, [loadParticipations, notify]);

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, isRead: true } : item));
      return true;
    } catch (error) {
      notify("error", "Could not mark notification as read", error instanceof Error ? error.message : "Please try again.");
      return false;
    }
  }, [notify]);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await apiRequest("/api/notifications/read-all", { method: "POST" });
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      return true;
    } catch (error) {
      notify("error", "Could not mark notifications as read", error instanceof Error ? error.message : "Please try again.");
      return false;
    }
  }, [notify]);

  const volunteerProgress = useMemo(
    () => getVolunteerProfileProgress(profile.volunteerForm),
    [profile.volunteerForm],
  );
  const activities = useMemo<HelperActivity[]>(() => [
    ...donations.map((donation) => ({
      id: donation.id,
      type: "Donation" as const,
      title: donation.campaignTitle,
      detail: donation.status === "demo"
        ? `${donation.amount.toLocaleString()} ${donation.currency} · demo record, no payment`
        : `${donation.amount.toLocaleString()} ${donation.currency} · ${donation.status}`,
      at: donation.date,
    })),
    ...participations.map((participation) => ({
      id: participation.id,
      type: "Volunteering" as const,
      title: participation.sessionTitle,
      detail: `${participation.campaignTitle} · ${participation.status}${participation.rejectionReason ? ` · Reason: ${participation.rejectionReason}` : ""}`,
      at: participation.activityAt,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()), [donations, participations]);

  const value = useMemo<HelperContextValue>(() => ({
    profile,
    volunteerProgress,
    donations,
    participations,
    campaigns,
    activities,
    notifications,
    cities,
    demoData: donations.some((donation) => donation.status === "demo"),
    isLoading,
    loadError,
    toast,
    saveProfile,
    saveVolunteerDraft,
    submitVolunteerProfile,
    registerForSession,
    cancelParticipation,
    markNotificationRead,
    markAllNotificationsRead,
    notify,
  }), [profile, volunteerProgress, donations, participations, campaigns, activities, notifications, cities, isLoading, loadError, toast, saveProfile, saveVolunteerDraft, submitVolunteerProfile, registerForSession, cancelParticipation, markNotificationRead, markAllNotificationsRead, notify]);

  return <HelperContext.Provider value={value}>{children}</HelperContext.Provider>;
}

export function useHelper() {
  const context = useContext(HelperContext);
  if (!context) throw new Error("useHelper must be used within HelperProvider");
  return context;
}
