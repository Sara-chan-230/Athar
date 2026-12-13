import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ApplicationStatus, DonationRecord, VolunteerProfileStatus } from "../admin/types";
import { mockDonations } from "../admin/data/mockCampaigns";
import { mockApplications, mockSessions, mockUsers, mockVolunteerProfiles } from "../admin/data/mockOperations";
import { getAtlasCampaigns, type AtlasCampaign, type AtlasSession } from "../services/atlasService";
import type { AuthUser } from "../services/authService";
import { getDemoDonations, subscribeToDemoDonations } from "../services/demoDonationStore";
import {
  allStatesPreviewParticipations,
  getPreviewDonations,
  getPreviewProfile,
  getVolunteerFormSample,
} from "./data/helperPreviewData";
import {
  getVolunteerProfileProgress,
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
  volunteerStatus: VolunteerProfileStatus | null;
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
  source: "sample" | "local";
}

export interface HelperActivity {
  id: string;
  type: "Donation" | "Volunteering";
  title: string;
  detail: string;
  at: string;
}

interface HelperToast {
  id: number;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}

interface HelperContextValue {
  profile: HelperProfile;
  volunteerProgress: VolunteerProfileProgress;
  donations: DonationRecord[];
  participations: HelperParticipation[];
  campaigns: AtlasCampaign[];
  activities: HelperActivity[];
  demoData: boolean;
  toast: HelperToast | null;
  saveProfile: (patch: Partial<HelperProfile>) => boolean;
  saveVolunteerDraft: (form: VolunteerProfileForm, silent?: boolean) => boolean;
  submitVolunteerProfile: (form: VolunteerProfileForm, confirmed: boolean) => boolean;
  registerForSession: (campaign: AtlasCampaign, session: AtlasSession) => boolean;
  cancelParticipation: (id: string) => boolean;
  notify: (tone: HelperToast["tone"], title: string, message?: string) => void;
}

const HelperContext = createContext<HelperContextValue | null>(null);
const STORAGE_PREFIX = "athar.helper.dashboard.";
const PARTICIPATION_STORAGE_PREFIX = "athar.helper.participations.";
const DEVELOPMENT_DATA = import.meta.env.DEV;

function setupStatusFromApproval(status: VolunteerProfileStatus | null): VolunteerSetupStatus {
  if (status === "approved") return "approved";
  if (status === "pending") return "pending_review";
  if (status === "rejected" || status === "need_info") return "changes_requested";
  return "not_started";
}

function isVolunteerSetupStatus(value: unknown): value is VolunteerSetupStatus {
  return value === "not_started" ||
    value === "in_progress" ||
    value === "pending_review" ||
    value === "approved" ||
    value === "changes_requested";
}

function getInitialProfile(user: AuthUser): HelperProfile {
  const previewProfile = DEVELOPMENT_DATA ? getPreviewProfile(user.email) : undefined;
  const sampleUser = DEVELOPMENT_DATA
    ? mockUsers.find((item) => item.email.toLowerCase() === user.email.toLowerCase() && item.role === "helper")
    : undefined;
  const sampleVolunteer = DEVELOPMENT_DATA
    ? mockVolunteerProfiles.find((item) => item.email.toLowerCase() === user.email.toLowerCase())
    : undefined;
  const city = user.city || sampleUser?.city || "";
  const base: HelperProfile = previewProfile ?? {
    fullName: sampleUser?.name ?? user.full_name,
    email: user.email,
    phone: sampleUser?.phone ?? user.phone ?? "",
    city,
    bio: sampleVolunteer?.intro ?? "",
    skills: sampleVolunteer?.skills ?? [],
    availability: sampleVolunteer?.availability ?? "",
    volunteerStatus: sampleVolunteer?.status ?? null,
    volunteerProfileStatus: setupStatusFromApproval(sampleVolunteer?.status ?? null),
    volunteerReviewNote: sampleVolunteer?.adminNote ?? "",
    volunteerForm: getVolunteerFormSample(user.email, city),
  };
  try {
    const saved = window.localStorage.getItem(`${STORAGE_PREFIX}${user.email.toLowerCase()}`);
    if (!saved) return base;
    const savedProfile = JSON.parse(saved) as Partial<HelperProfile>;
    const merged = { ...base, ...savedProfile };
    const savedForm = savedProfile.volunteerForm;
    return {
      ...merged,
      volunteerProfileStatus: isVolunteerSetupStatus(savedProfile.volunteerProfileStatus)
        ? savedProfile.volunteerProfileStatus
        : setupStatusFromApproval(savedProfile.volunteerStatus ?? base.volunteerStatus),
      volunteerForm: savedForm && typeof savedForm === "object"
        ? { ...base.volunteerForm, ...savedForm }
        : base.volunteerForm,
    };
  } catch {
    return base;
  }
}

function participationStatus(status: ApplicationStatus, attendance: string): HelperParticipationStatus {
  if (status === "rejected") return "Rejected";
  if (attendance === "attended") return "Attended";
  return status === "approved" ? "Registered" : "Pending";
}

function getSampleParticipations(email: string): HelperParticipation[] {
  if (!DEVELOPMENT_DATA) return [];
  if (getPreviewProfile(email)) return allStatesPreviewParticipations;
  return mockApplications
    .filter((application) => application.email.toLowerCase() === email.toLowerCase())
    .map((application) => {
      const session = mockSessions.find((item) => item.id === application.sessionId);
      return {
        id: application.id,
        campaignId: application.campaignId,
        campaignTitle: application.campaignTitle,
        sessionId: application.sessionId,
        sessionTitle: application.sessionTitle,
        date: session?.date ?? application.sessionDate.split(" · ")[0],
        activityAt: application.appliedAt,
        location: application.location,
        status: participationStatus(application.status, application.attendance),
        rejectionReason: application.rejectionReason,
        source: "sample" as const,
      };
    });
}

function isHelperParticipation(value: unknown): value is HelperParticipation {
  if (!value || typeof value !== "object") return false;
  const participation = value as Partial<HelperParticipation>;
  return typeof participation.id === "string" &&
    typeof participation.campaignId === "string" &&
    typeof participation.campaignTitle === "string" &&
    typeof participation.sessionId === "string" &&
    typeof participation.sessionTitle === "string" &&
    typeof participation.date === "string" &&
    typeof participation.activityAt === "string" &&
    typeof participation.location === "string" &&
    (participation.status === "Pending" || participation.status === "Registered" || participation.status === "Attended" || participation.status === "Cancelled" || participation.status === "Rejected") &&
    (participation.source === "sample" || participation.source === "local");
}

function getLocalParticipations(email: string): HelperParticipation[] {
  try {
    const raw = window.localStorage.getItem(`${PARTICIPATION_STORAGE_PREFIX}${email.toLowerCase()}`);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isHelperParticipation) : [];
  } catch {
    return [];
  }
}

export function HelperProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  const [profile, setProfile] = useState(() => getInitialProfile(user));
  const [localParticipations, setLocalParticipations] = useState(() => getLocalParticipations(user.email));
  const [demoDonations, setDemoDonations] = useState(() => getDemoDonations());
  const [toast, setToast] = useState<HelperToast | null>(null);
  const sampleDonations = useMemo(
    () => DEVELOPMENT_DATA
      ? getPreviewProfile(user.email)
        ? getPreviewDonations(user.email)
        : mockDonations.filter((item) => item.donorEmail.toLowerCase() === user.email.toLowerCase())
      : [],
    [user.email],
  );
  const donations = useMemo(() => [
    ...demoDonations.filter((item) =>
      (item.donorAccountEmail ?? item.donorEmail).toLowerCase() === user.email.toLowerCase(),
    ),
    ...sampleDonations,
  ], [demoDonations, sampleDonations, user.email]);
  const sampleParticipations = useMemo(() => getSampleParticipations(user.email), [user.email]);
  const campaigns = useMemo(() => getAtlasCampaigns(), []);
  const volunteerProgress = useMemo(
    () => getVolunteerProfileProgress(profile.volunteerForm),
    [profile.volunteerForm],
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const refresh = () => setDemoDonations(getDemoDonations());
    return subscribeToDemoDonations(refresh);
  }, []);

  const notify = useCallback((tone: HelperToast["tone"], title: string, message?: string) => {
    setToast({ id: Date.now(), tone, title, message });
  }, []);

  const persistParticipations = useCallback((next: HelperParticipation[]) => {
    try {
      window.localStorage.setItem(`${PARTICIPATION_STORAGE_PREFIX}${user.email.toLowerCase()}`, JSON.stringify(next));
      setLocalParticipations(next);
      return true;
    } catch {
      notify("error", "Could not save session update", "Check browser storage and try again.");
      return false;
    }
  }, [user.email, notify]);

  const saveProfile = useCallback((patch: Partial<HelperProfile>) => {
    const next = {
      ...profile,
      ...patch,
      ...(patch.city ? { volunteerForm: { ...profile.volunteerForm, city: patch.city } } : {}),
    };
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${user.email.toLowerCase()}`, JSON.stringify(next));
      setProfile(next);
      notify("success", "Profile updated", "Changes are saved on this device in the current prototype.");
      return true;
    } catch {
      notify("error", "Could not save profile", "Check browser storage and try again.");
      return false;
    }
  }, [profile, user.email, notify]);

  const saveVolunteerDraft = useCallback((form: VolunteerProfileForm, silent = false) => {
    const next = {
      ...profile,
      city: form.city.trim(),
      skills: [...form.skills, ...(form.otherSkills.trim() ? [form.otherSkills.trim()] : [])],
      availability: form.availability === "both"
        ? "Weekdays & weekends"
        : form.availability ? form.availability[0].toUpperCase() + form.availability.slice(1) : "",
      volunteerForm: form,
      volunteerProfileStatus: "in_progress" as const,
    };
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${user.email.toLowerCase()}`, JSON.stringify(next));
      setProfile(next);
      if (!silent) notify("success", "Progress saved", "Your volunteer profile is saved on this device.");
      return true;
    } catch {
      notify("error", "Could not save volunteer profile", "Check browser storage and try again.");
      return false;
    }
  }, [profile, user.email, notify]);

  const submitVolunteerProfile = useCallback((form: VolunteerProfileForm, confirmed: boolean) => {
    const progress = getVolunteerProfileProgress(form);
    if (!progress.isComplete) {
      notify("error", "Volunteer profile is incomplete", `Complete the required fields: ${progress.missingFields.slice(0, 3).join(", ")}.`);
      return false;
    }
    if (!confirmed) {
      notify("error", "Confirmation required", "Confirm that your information is accurate before submitting.");
      return false;
    }
    const next = {
      ...profile,
      city: form.city.trim(),
      skills: [...form.skills, ...(form.otherSkills.trim() ? [form.otherSkills.trim()] : [])],
      availability: form.availability === "both"
        ? "Weekdays & weekends"
        : form.availability ? form.availability[0].toUpperCase() + form.availability.slice(1) : "",
      volunteerForm: form,
      volunteerProfileStatus: "pending_review" as const,
      volunteerReviewNote: "",
      volunteerStatus: "pending" as const,
    };
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${user.email.toLowerCase()}`, JSON.stringify(next));
      setProfile(next);
      notify("success", "Volunteer profile submitted", "It is now pending admin review. Session requests are reviewed separately.");
      return true;
    } catch {
      notify("error", "Could not submit volunteer profile", "Check browser storage and try again.");
      return false;
    }
  }, [profile, user.email, notify]);

  const registerForSession = useCallback((campaign: AtlasCampaign, session: AtlasSession) => {
    if (profile.volunteerProfileStatus !== "approved") {
      const message = profile.volunteerProfileStatus === "pending_review"
        ? "Your volunteer profile is awaiting admin review. You can request sessions after it is approved."
        : "Complete and submit your volunteer profile before requesting a session.";
      notify("info", "Volunteer profile approval required", message);
      return false;
    }
    const startsAt = new Date(session.starts_at).getTime();
    if (session.status !== "open" || session.participations_count >= session.capacity || !Number.isFinite(startsAt) || startsAt <= Date.now()) {
      notify("info", "Session unavailable", "This session is closed, full, or has already started.");
      return false;
    }
    if (sampleParticipations.some((item) => item.sessionId === String(session.id) && item.status !== "Cancelled") ||
      localParticipations.some((item) => item.sessionId === String(session.id) && item.status !== "Cancelled")) {
      notify("info", "Already registered", "This session is already in your participation list.");
      return false;
    }
    const participation: HelperParticipation = {
      id: `local-${session.id}`,
      campaignId: String(campaign.id),
      campaignTitle: campaign.title,
      sessionId: String(session.id),
      sessionTitle: session.title,
      date: session.starts_at,
      activityAt: new Date().toISOString(),
      location: `${session.city} · ${session.location}`,
      status: "Pending",
      source: "local",
    };
    const saved = persistParticipations([
      ...localParticipations.filter((item) => item.sessionId !== participation.sessionId),
      participation,
    ]);
    if (saved) notify("success", "Request added to your preview", "Session requests are not sent to Athar in this prototype.");
    return saved;
  }, [localParticipations, persistParticipations, profile.volunteerProfileStatus, sampleParticipations, notify]);

  const cancelParticipation = useCallback((id: string) => {
    const item = [...localParticipations, ...sampleParticipations].find((participation) => participation.id === id);
    const sessionTime = item ? new Date(item.date).getTime() : Number.NaN;
    if (!item || item.status === "Attended" || item.status === "Cancelled" || item.status === "Rejected" || !Number.isFinite(sessionTime) || sessionTime < Date.now()) {
      notify("error", "This session can’t be cancelled", "Only upcoming, active participation can be cancelled.");
      return false;
    }
    if (localParticipations.some((participation) => participation.sessionId === item.sessionId && participation.status === "Cancelled")) {
      notify("error", "This session is already cancelled", "There is no active participation to cancel.");
      return false;
    }
    if (item.source === "local") {
      const next = localParticipations.map((participation) =>
        participation.id === id ? { ...participation, activityAt: new Date().toISOString(), status: "Cancelled" as const } : participation,
      );
      if (!persistParticipations(next)) return false;
    } else {
      if (!persistParticipations([
        ...localParticipations,
        { ...item, id: `cancelled-${item.id}`, activityAt: new Date().toISOString(), status: "Cancelled" as const, source: "local" as const },
      ])) return false;
    }
    notify("success", "Participation cancelled in your preview", "Cancellations are not sent to Athar in this prototype.");
    return true;
  }, [localParticipations, persistParticipations, sampleParticipations, notify]);

  const participations = useMemo(() => {
    const overrides = new Map(localParticipations.filter((item) => item.status === "Cancelled").map((item) => [item.sessionId, item]));
    const sample = sampleParticipations.map((item) => {
      const override = overrides.get(item.sessionId);
      return override ? { ...item, activityAt: override.activityAt, status: "Cancelled" as const } : item;
    });
    const local = localParticipations.filter((item) => !sample.some((source) => source.sessionId === item.sessionId));
    return [...sample, ...local].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [localParticipations, sampleParticipations]);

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
    demoData: DEVELOPMENT_DATA,
    toast,
    saveProfile,
    saveVolunteerDraft,
    submitVolunteerProfile,
    registerForSession,
    cancelParticipation,
    notify,
  }), [profile, volunteerProgress, donations, participations, campaigns, activities, toast, saveProfile, saveVolunteerDraft, submitVolunteerProfile, registerForSession, cancelParticipation, notify]);

  return <HelperContext.Provider value={value}>{children}</HelperContext.Provider>;
}

export function useHelper() {
  const context = useContext(HelperContext);
  if (!context) throw new Error("useHelper must be used within HelperProvider");
  return context;
}
