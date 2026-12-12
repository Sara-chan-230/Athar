import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { AidRequest, AidDocument, Distribution } from "../admin/types";
import type { AuthUser } from "../services/authService";
import {
  getBeneficiaryPreviewDistributions,
  getBeneficiaryPreviewNotifications,
  getBeneficiaryPreviewProfile,
  getBeneficiaryPreviewRequests,
  type BeneficiaryNotification,
  type BeneficiaryProfile,
} from "./data/beneficiaryMockData";

interface BeneficiaryToast {
  id: number;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}

interface BeneficiaryData {
  profile: BeneficiaryProfile;
  requests: AidRequest[];
  distributions: Distribution[];
  notifications: BeneficiaryNotification[];
}

interface BeneficiaryContextValue extends BeneficiaryData {
  storageWarning: string;
  toast: BeneficiaryToast | null;
  updateProfile: (patch: Partial<Pick<BeneficiaryProfile, "fullName" | "phone" | "city" | "address" | "householdSize" | "situation">>) => boolean;
  submitRequest: (input: { category: AidRequest["category"]; title: string; description: string; whyNeeded: string; assistanceType: string; requestedQuantity: string; amount: number; documents: AidDocument[] }) => string | null;
  respondToRequest: (requestId: string, response: string, documents: AidDocument[]) => boolean;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  notify: (tone: BeneficiaryToast["tone"], title: string, message?: string) => void;
  dismissToast: (id: number) => void;
}

const BeneficiaryContext = createContext<BeneficiaryContextValue | null>(null);
const STORAGE_PREFIX = "athar.beneficiary.dashboard.";

function getInitialData(user: AuthUser): { data: BeneficiaryData; warning: string } {
  const defaults: BeneficiaryData = {
    profile: getBeneficiaryPreviewProfile(user),
    requests: getBeneficiaryPreviewRequests(user.email),
    distributions: getBeneficiaryPreviewDistributions(user.email),
    notifications: getBeneficiaryPreviewNotifications(user.email),
  };
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${user.email.toLowerCase()}`);
    if (!raw) return { data: defaults, warning: "" };
    const parsed: Partial<BeneficiaryData> = JSON.parse(raw);
    return {
      data: {
        profile: { ...defaults.profile, ...parsed.profile, verificationStatus: defaults.profile.verificationStatus },
        requests: Array.isArray(parsed.requests) ? parsed.requests : defaults.requests,
        distributions: Array.isArray(parsed.distributions) ? parsed.distributions : defaults.distributions,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaults.notifications,
      },
      warning: "",
    };
  } catch {
    return { data: defaults, warning: "Saved preview data could not be read. You are viewing the sample data for this session." };
  }
}

export function BeneficiaryProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  const [initial] = useState(() => getInitialData(user));
  const [profile, setProfile] = useState(initial.data.profile);
  const [requests, setRequests] = useState(initial.data.requests);
  const [distributions, setDistributions] = useState(initial.data.distributions);
  const [notifications, setNotifications] = useState(initial.data.notifications);
  const [toast, setToast] = useState<BeneficiaryToast | null>(null);

  const notify = useCallback((tone: BeneficiaryToast["tone"], title: string, message?: string) => {
    const id = Date.now();
    setToast({ id, tone, title, message });
    window.setTimeout(() => setToast((current) => current?.id === id ? null : current), 4500);
  }, []);

  const persist = useCallback((data: BeneficiaryData, successTitle: string, message: string) => {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${user.email.toLowerCase()}`, JSON.stringify(data));
      setProfile(data.profile);
      setRequests(data.requests);
      setDistributions(data.distributions);
      setNotifications(data.notifications);
      notify("success", successTitle, message);
      return true;
    } catch {
      notify("error", "Could not save your changes", "Browser storage is unavailable. Your changes were not saved.");
      return false;
    }
  }, [notify, user.email]);

  const updateProfile = useCallback((patch: Partial<Pick<BeneficiaryProfile, "fullName" | "phone" | "city" | "address" | "householdSize" | "situation">>) => {
    const next = { ...profile, ...patch, verificationStatus: initial.data.profile.verificationStatus };
    return persist({ profile: next, requests, distributions, notifications }, "Profile updated", "Your changes are saved in this browser preview.");
  }, [distributions, initial.data.profile.verificationStatus, notifications, persist, profile, requests]);

  const submitRequest = useCallback((input: {
    category: AidRequest["category"];
    title: string;
    description: string;
    whyNeeded: string;
    assistanceType: string;
    requestedQuantity: string;
    amount: number;
    documents: AidDocument[];
  }) => {
    if (profile.verificationStatus !== "approved") {
      notify("error", "Account verification required", "Your account must be approved before you can submit an aid request.");
      return null;
    }
    const now = new Date().toISOString();
    const suffix = Date.now().toString().slice(-5);
    const request: AidRequest = {
      id: `local-aid-${Date.now()}`,
      reference: `REQ-${String(new Date().getFullYear()).slice(-2)}-${suffix}`,
      title: input.title.trim(),
      beneficiary: profile.fullName,
      beneficiaryEmail: profile.email,
      beneficiaryPhone: profile.phone,
      household: profile.householdSize,
      city: profile.city,
      address: profile.address,
      registeredAt: profile.joinedAt,
      verificationStatus: "verified",
      nationalIdMasked: "",
      category: input.category,
      assistanceType: input.assistanceType,
      requestedQuantity: input.requestedQuantity,
      affectedPeople: profile.householdSize,
      amount: input.amount,
      urgency: "standard",
      status: "pending",
      submittedAt: now,
      summary: input.description.trim().slice(0, 180),
      situation: input.description.trim(),
      whyNeeded: input.whyNeeded.trim(),
      documents: input.documents,
      decisionHistory: [{
        id: `local-history-${Date.now()}`,
        previousStatus: "pending",
        newStatus: "pending",
        admin: "System",
        at: now,
        decision: "Submitted",
        note: "Your request was received and added to the review queue.",
      }],
    };
    const notification: BeneficiaryNotification = {
      id: `local-notification-${Date.now()}`,
      title: "Your request has been received",
      message: `${request.reference} is now in the submitted queue.`,
      at: now,
      read: false,
      route: "/beneficiary/requests",
    };
    const nextRequests = [request, ...requests];
    if (!persist({ profile, requests: nextRequests, distributions, notifications: [notification, ...notifications] }, "Aid request submitted", `${request.reference} is awaiting review.`)) return null;
    return request.reference;
  }, [distributions, notifications, notify, persist, profile, requests]);

  const respondToRequest = useCallback((requestId: string, response: string, documents: AidDocument[]) => {
    const request = requests.find((item) => item.id === requestId);
    if (!request || request.status !== "need_info") {
      notify("error", "Request cannot be updated", "Only requests currently asking for more information can receive an update.");
      return false;
    }
    if (!response.trim() && documents.length === 0) {
      notify("error", "Add information before submitting", "Write a short response or attach a supporting document.");
      return false;
    }
    const now = new Date().toISOString();
    const note = [
      response.trim(),
      documents.length ? `${documents.length} supporting document${documents.length === 1 ? "" : "s"} added.` : "",
    ].filter(Boolean).join(" ");
    const updatedRequest: AidRequest = {
      ...request,
      documents: [...request.documents, ...documents],
      decisionHistory: [...request.decisionHistory, {
        id: `local-history-${Date.now()}`,
        previousStatus: request.status,
        newStatus: request.status,
        admin: profile.fullName,
        at: now,
        decision: "Additional information submitted",
        note,
      }],
    };
    const updatedRequests = requests.map((item) => item.id === requestId ? updatedRequest : item);
    const notification: BeneficiaryNotification = {
      id: `local-notification-${Date.now()}`,
      title: "Additional information submitted",
      message: `Your response for ${request.reference} is saved and awaiting review.`,
      at: now,
      read: false,
      route: `/beneficiary/requests?request=${encodeURIComponent(requestId)}`,
    };
    return persist({
      profile,
      requests: updatedRequests,
      distributions,
      notifications: [notification, ...notifications],
    }, "Response submitted", "The request status remains Information Needed until Athar reviews your update.");
  }, [distributions, notifications, notify, persist, profile, requests]);

  const markNotificationRead = useCallback((id: string) => {
    const next = notifications.map((item) => item.id === id ? { ...item, read: true } : item);
    persist({ profile, requests, distributions, notifications: next }, "Notification updated", "Marked as read.");
  }, [distributions, notifications, persist, profile, requests]);

  const markAllNotificationsRead = useCallback(() => {
    const next = notifications.map((item) => ({ ...item, read: true }));
    persist({ profile, requests, distributions, notifications: next }, "Notifications updated", "All notifications are marked as read.");
  }, [distributions, notifications, persist, profile, requests]);

  const dismissToast = useCallback((id: number) => {
    setToast((current) => current?.id === id ? null : current);
  }, []);

  const value = useMemo<BeneficiaryContextValue>(() => ({
    profile,
    requests,
    distributions,
    notifications,
    storageWarning: initial.warning,
    toast,
    updateProfile,
    submitRequest,
    respondToRequest,
    markNotificationRead,
    markAllNotificationsRead,
    notify,
    dismissToast,
  }), [profile, requests, distributions, notifications, initial.warning, toast, updateProfile, submitRequest, respondToRequest, markNotificationRead, markAllNotificationsRead, notify, dismissToast]);

  return <BeneficiaryContext.Provider value={value}>{children}</BeneficiaryContext.Provider>;
}

export function useBeneficiary() {
  const context = useContext(BeneficiaryContext);
  if (!context) throw new Error("useBeneficiary must be used within BeneficiaryProvider");
  return context;
}
