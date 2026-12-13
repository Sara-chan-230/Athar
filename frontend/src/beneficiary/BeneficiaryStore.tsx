import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AidRequest, AidDocument, Distribution } from "../admin/types";
import type { AuthUser } from "../services/authService";
import {
  createAidRequest,
  emptyBeneficiaryProfile,
  fetchBeneficiaryWorkspace,
  markAllBeneficiaryNotificationsRead,
  markBeneficiaryNotificationRead,
  resolveCityId,
  respondToAidRequest,
  saveBeneficiaryPreferences,
  saveBeneficiaryProfile,
  type BeneficiaryPreferences,
} from "./services/beneficiaryApi";
import type { BeneficiaryNotification, BeneficiaryProfile } from "./data/beneficiaryMockData";
import type { PlatformMeta } from "../services/apiClient";

interface BeneficiaryToast {
  id: number;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}

interface BeneficiaryContextValue {
  profile: BeneficiaryProfile;
  requests: AidRequest[];
  distributions: Distribution[];
  notifications: BeneficiaryNotification[];
  preferences: BeneficiaryPreferences;
  cities: PlatformMeta["cities"];
  isLoading: boolean;
  loadError: string;
  toast: BeneficiaryToast | null;
  reload: (silent?: boolean) => Promise<boolean>;
  updateProfile: (patch: Partial<Pick<BeneficiaryProfile, "fullName" | "phone" | "city" | "address" | "householdSize" | "situation">>) => Promise<boolean>;
  updatePreferences: (preferences: BeneficiaryPreferences) => Promise<boolean>;
  submitRequest: (input: {
    category: AidRequest["category"];
    title: string;
    description: string;
    whyNeeded: string;
    assistanceType: string;
    requestedQuantity: string;
    amount: number;
    documents: AidDocument[];
  }) => Promise<string | null>;
  respondToRequest: (requestId: string, response: string, documents: AidDocument[]) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  notify: (tone: BeneficiaryToast["tone"], title: string, message?: string) => void;
  dismissToast: (id: number) => void;
}

const BeneficiaryContext = createContext<BeneficiaryContextValue | null>(null);
const EMPTY_PREFERENCES: BeneficiaryPreferences = {
  requestUpdates: true,
  distributionUpdates: true,
  communityUpdates: false,
};

function errorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : "The request could not be completed.";
}

export function BeneficiaryProvider({ user, children }: { user: AuthUser; children: ReactNode }) {
  const [profile, setProfile] = useState(() => emptyBeneficiaryProfile(user));
  const [requests, setRequests] = useState<AidRequest[]>([]);
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [notifications, setNotifications] = useState<BeneficiaryNotification[]>([]);
  const [preferences, setPreferences] = useState<BeneficiaryPreferences>(EMPTY_PREFERENCES);
  const [cities, setCities] = useState<PlatformMeta["cities"]>([]);
  const [meta, setMeta] = useState<PlatformMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<BeneficiaryToast | null>(null);

  const notify = useCallback((tone: BeneficiaryToast["tone"], title: string, message?: string) => {
    const id = Date.now();
    setToast({ id, tone, title, message });
    window.setTimeout(() => setToast((current) => current?.id === id ? null : current), 4500);
  }, []);

  const reload = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setLoadError("");
    try {
      const workspace = await fetchBeneficiaryWorkspace(user);
      setProfile(workspace.profile);
      setRequests(workspace.requests);
      setDistributions(workspace.distributions);
      setNotifications(workspace.notifications);
      setPreferences(workspace.preferences);
      setCities(workspace.cities);
      setMeta(workspace.meta);
      return true;
    } catch (reason) {
      const message = errorMessage(reason);
      setLoadError(message);
      notify("error", "Could not load beneficiary data", message);
      return false;
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [notify, user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const updateProfile = useCallback(async (
    patch: Partial<Pick<BeneficiaryProfile, "fullName" | "phone" | "city" | "address" | "householdSize" | "situation">>,
  ) => {
    const next = { ...profile, ...patch };
    const cityId = resolveCityId(next.city, cities);
    if (!cityId) {
      notify("error", "Choose a listed city", "The city must match an available city in the Athar database.");
      return false;
    }
    try {
      await saveBeneficiaryProfile(next, cityId);
      setProfile(next);
      notify("success", "Profile updated", "Your changes have been saved to your Athar account.");
      await reload(true);
      return true;
    } catch (reason) {
      notify("error", "Could not update your profile", errorMessage(reason));
      return false;
    }
  }, [cities, notify, profile, reload]);

  const updatePreferences = useCallback(async (next: BeneficiaryPreferences) => {
    try {
      await saveBeneficiaryPreferences(next);
      setPreferences(next);
      notify("success", "Preferences saved", "Your notification preferences have been saved to your account.");
      return true;
    } catch (reason) {
      notify("error", "Could not save preferences", errorMessage(reason));
      return false;
    }
  }, [notify]);

  const submitRequest = useCallback(async (input: {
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
    if (!meta) {
      notify("error", "Request unavailable", "Beneficiary data has not finished loading. Please try again.");
      return null;
    }
    try {
      const created = await createAidRequest({ ...input, householdSize: profile.householdSize }, meta);
      await reload(true);
      notify("success", "Aid request submitted", `${created.reference} is awaiting review.`);
      return created.reference;
    } catch (reason) {
      notify("error", "Could not submit your request", errorMessage(reason));
      return null;
    }
  }, [meta, notify, profile, reload]);

  const respondToRequest = useCallback(async (requestId: string, response: string, documents: AidDocument[]) => {
    const request = requests.find((item) => item.id === requestId);
    if (!request || request.status !== "need_info") {
      notify("error", "Request cannot be updated", "Only requests currently asking for more information can receive an update.");
      return false;
    }
    if (!response.trim() && documents.length === 0) {
      notify("error", "Add information before submitting", "Write a short response or attach a supporting document.");
      return false;
    }
    if (!meta) {
      notify("error", "Request unavailable", "Beneficiary data has not finished loading. Please try again.");
      return false;
    }
    try {
      await respondToAidRequest(requestId, response, documents, meta);
      await reload(true);
      notify("success", "Response submitted", "Your update is saved and awaiting review.");
      return true;
    } catch (reason) {
      notify("error", "Could not submit your response", errorMessage(reason));
      return false;
    }
  }, [meta, notify, reload, requests]);

  const markNotificationRead = useCallback(async (id: string) => {
    try {
      await markBeneficiaryNotificationRead(id);
      setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
    } catch (reason) {
      notify("error", "Could not update notification", errorMessage(reason));
    }
  }, [notify]);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await markAllBeneficiaryNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    } catch (reason) {
      notify("error", "Could not update notifications", errorMessage(reason));
    }
  }, [notify]);

  const dismissToast = useCallback((id: number) => {
    setToast((current) => current?.id === id ? null : current);
  }, []);

  const value = useMemo<BeneficiaryContextValue>(() => ({
    profile,
    requests,
    distributions,
    notifications,
    preferences,
    cities,
    isLoading,
    loadError,
    toast,
    reload,
    updateProfile,
    updatePreferences,
    submitRequest,
    respondToRequest,
    markNotificationRead,
    markAllNotificationsRead,
    notify,
    dismissToast,
  }), [
    profile, requests, distributions, notifications, preferences, cities, isLoading, loadError, toast,
    reload, updateProfile, updatePreferences, submitRequest, respondToRequest, markNotificationRead,
    markAllNotificationsRead, notify, dismissToast,
  ]);

  return <BeneficiaryContext.Provider value={value}>{children}</BeneficiaryContext.Provider>;
}

export function useBeneficiary() {
  const context = useContext(BeneficiaryContext);
  if (!context) throw new Error("useBeneficiary must be used within BeneficiaryProvider");
  return context;
}
