import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  ActivityItem,
  AdminCampaign,
  AdminCampaignPatch,
  AdminNotification,
  AdminUser,
  AidStatus,
  AttendanceState,
  CampaignAction,
  CommunityPost,
  CreateDraftCampaignInput,
  DistributionStatus,
  DonationStats,
  MediaType,
  PostStatus,
  Toast,
  UserRole,
  VolunteerApplicationRecord,
  VolunteerProfileStatus,
  VolunteerSession,
} from "../types";
import { actionCopy, validateTransition } from "../services/campaignIntegrity";
import {
  adminApi,
  createCampaign as persistCampaign,
  createCommunityPost as persistCommunityPost,
  createVolunteerSession as persistSession,
  fetchAdminWorkspace,
  updateCommunityPost as persistCommunityPostChanges,
  updateCampaign as persistCampaignChanges,
} from "../services/adminApi";
import { fetchPlatformMeta } from "../../services/apiClient";

export interface PlatformSettings {
  platformName: string;
  contactEmail: string;
  contactPhone: string;
  hqAddress: string;
  receiptThankYou: string;
  notifyCriticalAid: boolean;
  notifyModeration: boolean;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: "Athar Humanitarian Foundation",
  contactEmail: "desk@athar-relief.ma",
  contactPhone: "+212 537-68-42-10",
  hqAddress: "Avenue Mohammed V, Imm. 14, Rabat 10000, Morocco",
  receiptThankYou: "Thank you for being part of the change. Your generosity makes a difference.",
  notifyCriticalAid: true,
  notifyModeration: true,
};

interface AdminState {
  campaigns: AdminCampaign[];
  donations: import("../types").DonationRecord[];
  donationStats: DonationStats;
  aidRequests: import("../types").AidRequest[];
  distributions: import("../types").Distribution[];
  volunteerProfiles: import("../types").VolunteerProfileReview[];
  applications: VolunteerApplicationRecord[];
  sessions: VolunteerSession[];
  users: AdminUser[];
  posts: CommunityPost[];
  activity: ActivityItem[];
  notifications: AdminNotification[];
  toasts: Toast[];
  settings: PlatformSettings;
}

export interface AdminActions {
  runCampaignAction: (id: string, action: CampaignAction, options?: { note?: string }) => Promise<boolean>;
  createDraftCampaign: (input: CreateDraftCampaignInput) => Promise<string | null>;
  editCampaign: (id: string, patch: AdminCampaignPatch) => Promise<void>;
  createSession: (input: {
    campaignId: string; title: string; date: string; location: string; capacity: number;
  }) => Promise<void>;
  updateSessionStatus: (id: string, status: VolunteerSession["status"]) => Promise<void>;
  refundDonation: (id: string, reason: string) => Promise<void>;
  reviewVolunteerProfile: (id: string, decision: VolunteerProfileStatus, note: string) => Promise<void>;
  setAidStatus: (id: string, status: AidStatus, note?: string) => Promise<void>;
  verifyAidDocument: (aidId: string, docId: string, verified: boolean) => Promise<void>;
  createDistribution: (input: {
    title: string; region: string; location: string; campaignTitle: string;
    beneficiaryName: string; linkedRequestRef?: string; items: string; quantity: number;
    beneficiaries: number; plannedFor: string; distributorId?: string; distributorName: string;
  }) => Promise<void>;
  setDistributionStatus: (id: string, status: DistributionStatus, note?: string) => Promise<void>;
  assignDistributor: (id: string, distributorId: string | undefined, distributorName: string) => Promise<void>;
  setApplicationStatus: (id: string, status: "approved" | "rejected", reason?: string) => Promise<void>;
  setParticipationAttendance: (id: string, attendance: AttendanceState) => Promise<void>;
  createStaffUser: (input: {
    name: string; email: string; phone: string; city: string;
    role: Extract<UserRole, "distributor" | "admin">;
    password: string;
  }) => Promise<void>;
  patchUser: (id: string, patch: Partial<AdminUser>) => Promise<void>;
  createPost: (input: {
    title: string; excerpt: string; category: string; city: string;
    mediaType: MediaType; status: PostStatus; image?: string; videoUrl?: string;
    galleryUrls?: string[]; featured?: boolean;
  }) => Promise<void>;
  patchPost: (id: string, patch: Partial<CommunityPost>) => Promise<void>;
  removePost: (id: string) => Promise<void>;
  moderateComment: (postId: string, commentId: string, status: "dismissed" | "removed") => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<PlatformSettings>) => Promise<void>;
  toast: (tone: Toast["tone"], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

interface StoreValue {
  state: AdminState;
  actions: AdminActions;
}

const emptyState: AdminState = {
  campaigns: [],
  donations: [],
  donationStats: {
    completedVolume: 0,
    completedCount: 0,
    receiptsReady: 0,
    pendingCount: 0,
    refundedCount: 0,
    demoCount: 0,
    demoVolume: 0,
  },
  aidRequests: [],
  distributions: [],
  volunteerProfiles: [],
  applications: [],
  sessions: [],
  users: [],
  posts: [],
  activity: [],
  notifications: [],
  toasts: [],
  settings: DEFAULT_PLATFORM_SETTINGS,
};

const AdminContext = createContext<StoreValue | null>(null);
let sequence = 0;
const makeId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${sequence++}`;
const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "The request could not be completed.";
const idNumber = (value: string | undefined) =>
  value && /^\d+$/.test(value) ? Number(value) : undefined;

export function AdminProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AdminState>(emptyState);

  const toast = useCallback((tone: Toast["tone"], title: string, message?: string) => {
    const id = makeId("toast");
    setState((current) => ({
      ...current,
      toasts: [...current.toasts.slice(-2), { id, tone, title, message }],
    }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        setState((current) => ({
          ...current,
          toasts: current.toasts.filter((item) => item.id !== id),
        }));
      }, 5200);
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      toasts: current.toasts.filter((item) => item.id !== id),
    }));
  }, []);

  const refresh = useCallback(async () => {
    const workspace = await fetchAdminWorkspace();
    setState((current) => ({ ...current, ...workspace }));
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAdminWorkspace()
      .then((workspace) => {
        if (active) setState((current) => ({ ...current, ...workspace }));
      })
      .catch((error: unknown) => {
        if (active) toast("error", "Could not load admin workspace", getErrorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const mutate = useCallback(
    async <T,>(operation: () => Promise<T>, title: string, message?: string): Promise<{ ok: boolean; value?: T }> => {
      try {
        const value = await operation();
        await refresh();
        toast("success", title, message);
        return { ok: true, value };
      } catch (error) {
        toast("error", `${title} failed`, getErrorMessage(error));
        return { ok: false };
      }
    },
    [refresh, toast],
  );

  const runCampaignAction = useCallback<AdminActions["runCampaignAction"]>(
    async (campaignId, action, options) => {
      const campaign = state.campaigns.find((item) => item.id === campaignId);
      if (!campaign) {
        toast("error", "Campaign not found", "Refresh the workspace and try again.");
        return false;
      }
      if (action === "delete") {
        const result = await mutate(
          () => adminApi.request(`/api/admin/campaigns/${campaignId}`, { method: "DELETE" }),
          "Campaign deleted",
          campaign.title,
        );
        return result.ok;
      }
      const transition = validateTransition(campaign, action);
      if (!transition.ok || !transition.nextStatus) {
        toast("error", "Action unavailable", transition.error);
        return false;
      }
      const target = action === "restore"
        ? (campaign.publishedAt ? "active" : "draft")
        : transition.nextStatus;
      const result = await mutate(
        () => adminApi.request(`/api/admin/campaigns/${campaignId}/status`, {
          method: "PATCH",
          body: {
            status: target,
            reason: action === "cancel" ? options?.note : undefined,
            note: options?.note,
          },
        }),
        `${actionCopy(campaign, action).verb} campaign`,
        campaign.title,
      );
      return result.ok;
    },
    [mutate, state.campaigns, toast],
  );

  const createDraftCampaign = useCallback<AdminActions["createDraftCampaign"]>(
    async (input) => {
      if (!input.title.trim()) {
        toast("error", "Title required", "Give the campaign a clear title.");
        return null;
      }
      const result = await mutate(
        () => persistCampaign(input),
        "Draft created",
        "The campaign was saved to the database.",
      );
      return result.ok ? result.value ?? null : null;
    },
    [mutate, toast],
  );

  const editCampaign = useCallback<AdminActions["editCampaign"]>(
    async (campaignId, patch) => {
      const campaign = state.campaigns.find((item) => item.id === campaignId);
      if (!campaign) {
        toast("error", "Campaign not found");
        return;
      }
      await mutate(
        () => persistCampaignChanges(campaignId, patch, campaign),
        "Campaign updated",
        patch.title ?? "Changes saved to the database.",
      );
    },
    [mutate, state.campaigns, toast],
  );

  const createSession = useCallback<AdminActions["createSession"]>(
    async (input) => {
      await mutate(() => persistSession(input), "Volunteer session created", input.title);
    },
    [mutate],
  );

  const updateSessionStatus = useCallback<AdminActions["updateSessionStatus"]>(
    async (sessionId, status) => {
      await mutate(
        () => adminApi.request(`/api/admin/volunteer-sessions/${sessionId}`, {
          method: "PATCH",
          body: { status: status === "upcoming" ? "open" : status },
        }),
        "Session updated",
        `Session marked ${status}.`,
      );
    },
    [mutate],
  );

  const refundDonation = useCallback<AdminActions["refundDonation"]>(
    async (donationId, reason) => {
      await mutate(
        () => adminApi.request(`/api/admin/donations/${donationId}/refund`, {
          method: "POST",
          body: { reason },
        }),
        "Donation refund recorded",
        "The donation record remains in the financial history.",
      );
    },
    [mutate],
  );

  const reviewVolunteerProfile = useCallback<AdminActions["reviewVolunteerProfile"]>(
    async (profileId, status, note) => {
      const backendStatus = status === "pending" ? "pending_review" :
        status === "need_info" ? "changes_requested" : status;
      await mutate(
        () => adminApi.request(`/api/admin/volunteers/${profileId}/review`, {
          method: "PATCH",
          body: { status: backendStatus, note },
        }),
        "Volunteer profile reviewed",
        status.replace("_", " "),
      );
    },
    [mutate],
  );

  const setAidStatus = useCallback<AdminActions["setAidStatus"]>(
    async (requestId, status, note) => {
      await mutate(
        () => adminApi.request(`/api/admin/aid-requests/${requestId}/review`, {
          method: "PATCH",
          body: { status, decision: status.replace("_", " "), note },
        }),
        "Aid request updated",
        `Request status: ${status.replace("_", " ")}.`,
      );
    },
    [mutate],
  );

  const verifyAidDocument = useCallback<AdminActions["verifyAidDocument"]>(
    async (_aidId, documentId, verified) => {
      await mutate(
        () => adminApi.request(`/api/admin/aid-documents/${documentId}/verification`, {
          method: "PATCH",
          body: { verified },
        }),
        verified ? "Document verified" : "Document verification removed",
      );
    },
    [mutate],
  );

  const createDistribution = useCallback<AdminActions["createDistribution"]>(
    async (input) => {
      try {
        const meta = await fetchPlatformMeta();
        const linkedRequest = state.aidRequests.find((item) => item.reference === input.linkedRequestRef);
        const selectedCampaign = state.campaigns.find((item) => item.title === input.campaignTitle);
        const distributor = state.users.find((item) => item.id === input.distributorId);
        const region = meta.regions.find((item) => item.name.toLowerCase() === input.region.toLowerCase());
        const itemNames = input.items.split(",").map((item) => item.trim()).filter(Boolean);
        const result = await mutate(
          () => adminApi.request("/api/admin/distributions", {
            method: "POST",
            body: {
              distributor_id: distributor?.distributorProfileId ? idNumber(distributor.distributorProfileId) : null,
              beneficiary_profile_id: linkedRequest?.beneficiaryProfileId ? idNumber(linkedRequest.beneficiaryProfileId) : null,
              campaign_id: selectedCampaign ? idNumber(selectedCampaign.id) : null,
              aid_request_id: linkedRequest ? idNumber(linkedRequest.id) : null,
              region_id: region?.id ?? null,
              region: input.region,
              title: input.title,
              location: input.location,
              recipient_label: input.beneficiaryName,
              beneficiary_count: Math.max(1, Math.floor(input.beneficiaries)),
              scheduled_at: new Date(input.plannedFor).toISOString(),
              items: itemNames.map((name) => ({
                name,
                unit: "units",
                expected_quantity: Math.max(0, Math.floor(input.quantity / Math.max(1, itemNames.length))),
              })),
            },
          }),
          "Distribution created",
          input.title,
        );
        if (!result.ok) return;
      } catch (error) {
        toast("error", "Distribution creation failed", getErrorMessage(error));
      }
    },
    [mutate, state.aidRequests, state.campaigns, state.users, toast],
  );

  const setDistributionStatus = useCallback<AdminActions["setDistributionStatus"]>(
    async (distributionId, status, note) => {
      await mutate(
        () => adminApi.request(`/api/admin/distributions/${distributionId}`, {
          method: "PATCH",
          body: { status, note },
        }),
        "Distribution updated",
        status.replace("_", " "),
      );
    },
    [mutate],
  );

  const assignDistributor = useCallback<AdminActions["assignDistributor"]>(
    async (distributionId, distributorId) => {
      const user = state.users.find((item) => item.id === distributorId);
      await mutate(
        () => adminApi.request(`/api/admin/distributions/${distributionId}`, {
          method: "PATCH",
          body: { distributor_user_id: user ? idNumber(user.id) : null },
        }),
        "Distributor assignment saved",
        user?.name ?? "Distribution unassigned",
      );
    },
    [mutate, state.users],
  );

  const setApplicationStatus = useCallback<AdminActions["setApplicationStatus"]>(
    async (applicationId, status, reason) => {
      await mutate(
        () => adminApi.request(`/api/admin/volunteer-applications/${applicationId}/review`, {
          method: "PATCH",
          body: { status, rejection_reason: reason },
        }),
        `Participation ${status}`,
      );
    },
    [mutate],
  );

  const setParticipationAttendance = useCallback<AdminActions["setParticipationAttendance"]>(
    async (applicationId, attendance) => {
      await mutate(
        () => adminApi.request(`/api/admin/volunteer-applications/${applicationId}/attendance`, {
          method: "PATCH",
          body: { attendance_status: attendance },
        }),
        "Attendance updated",
        attendance.replace("_", " "),
      );
    },
    [mutate],
  );

  const createStaffUser = useCallback<AdminActions["createStaffUser"]>(
    async (input) => {
      await mutate(
        () => adminApi.request("/api/admin/users", {
          method: "POST",
          body: {
            name: input.name,
            email: input.email,
            phone: input.phone,
            city: input.city,
            role: input.role,
            password: input.password,
          },
        }),
        "Staff account created",
        `${input.name} can set a password through account recovery.`,
      );
    },
    [mutate],
  );

  const patchUser = useCallback<AdminActions["patchUser"]>(
    async (userId, patch) => {
      try {
        const profileId = state.users.find((item) => item.id === userId)?.beneficiaryProfileId;
        if (patch.verified !== undefined && profileId) {
          await adminApi.request(`/api/admin/beneficiaries/${profileId}/verification`, {
            method: "PATCH",
            body: { status: patch.verified ? "approved" : "pending" },
          });
        }
        if (patch.status !== undefined) {
          await adminApi.request(`/api/admin/users/${userId}/status`, {
            method: "PATCH",
            body: { status: patch.status },
          });
        }
        await refresh();
        toast("success", "User updated", "Changes saved to the database.");
      } catch (error) {
        toast("error", "User update failed", getErrorMessage(error));
      }
    },
    [refresh, state.users, toast],
  );

  const createPost = useCallback<AdminActions["createPost"]>(
    async (input) => {
      await mutate(
        () => persistCommunityPost(input),
        input.status === "published" ? "Post published" : "Post saved",
        input.title,
      );
    },
    [mutate, toast],
  );

  const patchPost = useCallback<AdminActions["patchPost"]>(
    async (postId, patch) => {
      try {
        await mutate(
          () => persistCommunityPostChanges(postId, {
            title: patch.title,
            excerpt: patch.excerpt,
            category: patch.category,
            status: patch.status,
            featured: patch.featured,
            city: patch.city,
            mediaType: patch.mediaType,
            image: patch.image,
            videoUrl: patch.videoUrl,
            galleryUrls: patch.galleryUrls,
            clearMedia: patch.mediaType === "text",
          }),
          "Post updated",
        );
      } catch (error) {
        toast("error", "Post update failed", getErrorMessage(error));
      }
    },
    [mutate, toast],
  );

  const removePost = useCallback<AdminActions["removePost"]>(
    async (postId) => {
      await mutate(
        () => adminApi.request(`/api/admin/community/posts/${postId}`, { method: "DELETE" }),
        "Post deleted",
      );
    },
    [mutate],
  );

  const moderateComment = useCallback<AdminActions["moderateComment"]>(
    async (_postId, commentId, status) => {
      await mutate(
        () => adminApi.request(`/api/admin/community/comments/${commentId}/moderate`, {
          method: "PATCH",
          body: { status },
        }),
        `Comment ${status}`,
      );
    },
    [mutate],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setState((current) => ({
      ...current,
      notifications: current.notifications.map((item) =>
        item.id === notificationId ? { ...item, read: true } : item,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((current) => ({
      ...current,
      notifications: current.notifications.map((item) => ({ ...item, read: true })),
    }));
  }, []);

  const updateSettings = useCallback<AdminActions["updateSettings"]>(
    async (patch) => {
      const settings = { ...state.settings, ...patch };
      await mutate(
        () => adminApi.request("/api/admin/settings", { method: "PUT", body: settings }),
        "Settings saved",
        "Configuration is persisted in the database.",
      );
    },
    [mutate, state.settings],
  );

  const actions = useMemo<AdminActions>(() => ({
    runCampaignAction,
    createDraftCampaign,
    editCampaign,
    createSession,
    updateSessionStatus,
    refundDonation,
    reviewVolunteerProfile,
    setAidStatus,
    verifyAidDocument,
    createDistribution,
    setDistributionStatus,
    assignDistributor,
    setApplicationStatus,
    setParticipationAttendance,
    createStaffUser,
    patchUser,
    createPost,
    patchPost,
    removePost,
    moderateComment,
    markNotificationRead,
    markAllNotificationsRead,
    updateSettings,
    toast,
    dismissToast,
  }), [
    runCampaignAction, createDraftCampaign, editCampaign, createSession,
    updateSessionStatus, refundDonation, reviewVolunteerProfile, setAidStatus,
    verifyAidDocument, createDistribution, setDistributionStatus,
    assignDistributor, setApplicationStatus, setParticipationAttendance,
    createStaffUser, patchUser, createPost, patchPost, removePost, moderateComment,
    markNotificationRead, markAllNotificationsRead, updateSettings, toast, dismissToast,
  ]);

  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): StoreValue {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin must be used inside <AdminProvider>");
  return context;
}
