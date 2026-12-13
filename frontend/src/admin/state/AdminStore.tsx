import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  ActivityItem,
  AdminCampaign,
  AdminNotification,
  AdminUser,
  AidRequest,
  AidStatus,
  AttendanceState,
  CampaignAction,
  CampaignEvent,
  CampaignStatus,
  CommunityPost,
  Distribution,
  DistributionStatus,
  DonationRecord,
  MediaType,
  PostStatus,
  Toast,
  UserRole,
  VolunteerApplicationRecord,
  VolunteerProfileReview,
  VolunteerProfileStatus,
  VolunteerSession,
} from "../types";
import { mockCampaigns, mockDonations } from "../data/mockCampaigns";
import {
  mockAidRequests,
  mockApplications,
  mockDistributions,
  mockPosts,
  mockSessions,
  mockUsers,
  mockVolunteerProfiles,
} from "../data/mockOperations";
import { mockActivity } from "../data/mockInsights";
import { mockNotifications } from "../data/mockNotifications";
import { actionCopy, evaluateDelete, validateTransition } from "../services/campaignIntegrity";
import { getDemoDonations, subscribeToDemoDonations } from "../../services/demoDonationStore";

/**
 * LOCAL PROTOTYPE STORE — React state only.
 * Simulated operations, fake data, no API, no database. Nothing written here
 * is a permanent record; the Laravel backend will enforce every rule later.
 */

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
  donations: DonationRecord[];
  aidRequests: AidRequest[];
  distributions: Distribution[];
  volunteerProfiles: VolunteerProfileReview[];
  applications: VolunteerApplicationRecord[];
  sessions: VolunteerSession[];
  users: AdminUser[];
  posts: CommunityPost[];
  activity: ActivityItem[];
  notifications: AdminNotification[];
  toasts: Toast[];
  settings: PlatformSettings;
}

type Action =
  | {
      type: "campaign/setStatus";
      id: string;
      status: CampaignStatus;
      event: CampaignEvent;
      activity: ActivityItem;
      patch: Partial<AdminCampaign>;
    }
  | { type: "campaign/delete"; id: string }
  | { type: "campaign/create"; campaign: AdminCampaign }
  | { type: "campaign/patch"; id: string; patch: Partial<AdminCampaign> }
  | { type: "session/create"; session: VolunteerSession; campaignId: string }
  | { type: "session/patch"; id: string; patch: Partial<VolunteerSession> }
  | { type: "donation/refund"; id: string; reason: string; at: string }
  | { type: "volunteerProfile/review"; id: string; status: VolunteerProfileStatus; note: string }
  | { type: "aid/review"; id: string; status: AidStatus; note: string; at: string; decisionLabel: string }
  | { type: "aid/verifyDoc"; aidId: string; docId: string; verified: boolean }
  | { type: "distribution/create"; distribution: Distribution }
  | { type: "distribution/setStatus"; id: string; status: DistributionStatus; progressPct: number; note?: string; timelineEntry: Distribution["timeline"][number] }
  | { type: "distribution/assign"; id: string; distributorId?: string; distributorName: string; timelineEntry: Distribution["timeline"][number] }
  | { type: "application/setStatus"; id: string; status: "approved" | "rejected"; reason?: string }
  | { type: "application/setAttendance"; id: string; attendance: AttendanceState }
  | { type: "user/create"; user: AdminUser }
  | { type: "user/patch"; id: string; patch: Partial<AdminUser> }
  | { type: "post/create"; post: CommunityPost }
  | { type: "post/patch"; id: string; patch: Partial<CommunityPost> }
  | { type: "post/remove"; id: string }
  | { type: "post/moderateComment"; postId: string; commentId: string; status: "dismissed" | "removed" }
  | { type: "notification/read"; id: string }
  | { type: "notification/readAll" }
  | { type: "settings/update"; patch: Partial<PlatformSettings> }
  | { type: "activity/prepend"; item: ActivityItem }
  | { type: "toast/push"; toast: Toast }
  | { type: "toast/dismiss"; id: string };

const initialState: AdminState = {
  campaigns: mockCampaigns,
  donations: mockDonations,
  aidRequests: mockAidRequests,
  distributions: mockDistributions,
  volunteerProfiles: mockVolunteerProfiles,
  applications: mockApplications,
  sessions: mockSessions,
  users: mockUsers,
  posts: mockPosts,
  activity: mockActivity,
  notifications: mockNotifications,
  toasts: [],
  settings: { ...DEFAULT_PLATFORM_SETTINGS },
};

let seq = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`;
const nowIso = () => new Date().toISOString();
const shortNow = () =>
  new Date().toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

function reducer(state: AdminState, action: Action): AdminState {
  switch (action.type) {
    case "campaign/setStatus":
      return {
        ...state,
        campaigns: state.campaigns.map((c) =>
          c.id === action.id
            ? {
                ...c,
                ...action.patch,
                status: action.status,
                events: [action.event, ...c.events],
              }
            : c,
        ),
        activity: [action.activity, ...state.activity].slice(0, 24),
      };
    case "campaign/delete":
      return { ...state, campaigns: state.campaigns.filter((c) => c.id !== action.id) };
    case "campaign/create":
      return { ...state, campaigns: [action.campaign, ...state.campaigns] };
    case "campaign/patch":
      return {
        ...state,
        campaigns: state.campaigns.map((c) =>
          c.id === action.id ? { ...c, ...action.patch } : c,
        ),
      };
    case "session/create":
      return {
        ...state,
        sessions: [action.session, ...state.sessions],
        campaigns: state.campaigns.map((c) =>
          c.id === action.campaignId ? { ...c, sessionCount: c.sessionCount + 1 } : c,
        ),
      };
    case "session/patch":
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === action.id ? { ...s, ...action.patch } : s,
        ),
      };
    case "donation/refund":
      return {
        ...state,
        donations: state.donations.map((d) =>
          d.id === action.id
            ? {
                ...d,
                status: "refunded",
                refundReason: action.reason,
                refundedAt: action.at,
              }
            : d,
        ),
      };
    case "volunteerProfile/review": {
      const reviewed = state.volunteerProfiles.find((vp) => vp.id === action.id);
      return {
        ...state,
        volunteerProfiles: state.volunteerProfiles.map((vp) =>
          vp.id === action.id
            ? { ...vp, status: action.status, adminNote: action.note || vp.adminNote }
            : vp,
        ),
        users: reviewed
          ? state.users.map((u) =>
              u.id === reviewed.userId ? { ...u, volunteerProfileStatus: action.status } : u,
            )
          : state.users,
      };
    }
    case "aid/review":
      return {
        ...state,
        aidRequests: state.aidRequests.map((a) =>
          a.id === action.id
            ? {
                ...a,
                status: action.status,
                assignedTo: a.assignedTo ?? "Younes B.",
                decisionHistory: [
                  {
                    id: uid("hist"),
                    previousStatus: a.status,
                    newStatus: action.status,
                    admin: "Younes Belkacem",
                    at: action.at,
                    decision: action.decisionLabel,
                    note: action.note,
                  },
                  ...a.decisionHistory,
                ],
              }
            : a,
        ),
      };
    case "aid/verifyDoc":
      return {
        ...state,
        aidRequests: state.aidRequests.map((a) =>
          a.id === action.aidId
            ? {
                ...a,
                documents: a.documents.map((d) =>
                  d.id === action.docId ? { ...d, verified: action.verified } : d,
                ),
              }
            : a,
        ),
      };
    case "distribution/create":
      return { ...state, distributions: [action.distribution, ...state.distributions] };
    case "distribution/setStatus":
      return {
        ...state,
        distributions: state.distributions.map((d) =>
          d.id === action.id
            ? {
                ...d,
                status: action.status,
                progressPct: action.progressPct,
                note: action.note ?? d.note,
                reportedProblem:
                  action.status === "issue" ? action.note ?? d.reportedProblem : d.reportedProblem,
                deliveryConfirmation:
                  action.status === "delivered" || action.status === "verified"
                    ? action.note ?? d.deliveryConfirmation ?? "Delivered and signed locally."
                    : d.deliveryConfirmation,
                timeline: [action.timelineEntry, ...d.timeline],
              }
            : d,
        ),
      };
    case "distribution/assign":
      return {
        ...state,
        distributions: state.distributions.map((d) =>
          d.id === action.id
            ? {
                ...d,
                distributorId: action.distributorId,
                distributorName: action.distributorName,
                status: d.status === "pending" ? "assigned" : d.status,
                progressPct: d.status === "pending" ? 25 : d.progressPct,
                timeline: [action.timelineEntry, ...d.timeline],
              }
            : d,
        ),
      };
    case "application/setStatus":
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id
            ? { ...a, status: action.status, rejectionReason: action.reason }
            : a,
        ),
      };
    case "application/setAttendance":
      return {
        ...state,
        applications: state.applications.map((a) =>
          a.id === action.id ? { ...a, attendance: action.attendance } : a,
        ),
      };
    case "user/create":
      return { ...state, users: [action.user, ...state.users] };
    case "user/patch":
      return {
        ...state,
        users: state.users.map((u) => (u.id === action.id ? { ...u, ...action.patch } : u)),
      };
    case "post/create":
      return { ...state, posts: [action.post, ...state.posts] };
    case "post/patch":
      return {
        ...state,
        posts: state.posts.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)),
      };
    case "post/remove":
      return { ...state, posts: state.posts.filter((p) => p.id !== action.id) };
    case "post/moderateComment":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.postId
            ? {
                ...p,
                flaggedComments: p.flaggedComments?.map((c) =>
                  c.id === action.commentId ? { ...c, status: action.status } : c,
                ),
              }
            : p,
        ),
      };
    case "notification/read":
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.id ? { ...n, read: true } : n,
        ),
      };
    case "notification/readAll":
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };
    case "settings/update":
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case "activity/prepend":
      return { ...state, activity: [action.item, ...state.activity].slice(0, 24) };
    case "toast/push":
      return { ...state, toasts: [...state.toasts.slice(-2), action.toast] };
    case "toast/dismiss":
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
  }
}

export interface AdminActions {
  runCampaignAction: (id: string, action: CampaignAction, options?: { note?: string }) => boolean;
  createDraftCampaign: (input: {
    title: string;
    kind: AdminCampaign["kind"];
    city: string;
    category: string;
    goalAmount: number;
    description: string;
    volunteerRequirements?: string;
    coverImage?: string;
    coverVideo?: string;
  }) => string | null;
  editCampaign: (id: string, patch: Partial<AdminCampaign>) => void;
  createSession: (input: {
    campaignId: string;
    title: string;
    date: string;
    location: string;
    capacity: number;
  }) => void;
  updateSessionStatus: (id: string, status: VolunteerSession["status"]) => void;
  refundDonation: (id: string, reason: string) => void;
  reviewVolunteerProfile: (id: string, decision: VolunteerProfileStatus, note: string) => void;
  setAidStatus: (id: string, status: AidStatus, note?: string) => void;
  verifyAidDocument: (aidId: string, docId: string, verified: boolean) => void;
  createDistribution: (input: {
    title: string;
    region: string;
    location: string;
    campaignTitle: string;
    beneficiaryName: string;
    linkedRequestRef?: string;
    items: string;
    quantity: number;
    beneficiaries: number;
    plannedFor: string;
    distributorId?: string;
    distributorName: string;
  }) => void;
  setDistributionStatus: (id: string, status: DistributionStatus, note?: string) => void;
  assignDistributor: (id: string, distributorId: string | undefined, distributorName: string) => void;
  setApplicationStatus: (id: string, status: "approved" | "rejected", reason?: string) => void;
  setParticipationAttendance: (id: string, attendance: AttendanceState) => void;
  createStaffUser: (input: {
    name: string;
    email: string;
    phone: string;
    city: string;
    role: Extract<UserRole, "distributor" | "admin">;
  }) => void;
  patchUser: (id: string, patch: Partial<AdminUser>) => void;
  createPost: (input: {
    title: string;
    excerpt: string;
    category: string;
    city: string;
    mediaType: MediaType;
    status: PostStatus;
    image?: string;
    videoUrl?: string;
    galleryUrls?: string[];
    featured?: boolean;
  }) => void;
  patchPost: (id: string, patch: Partial<CommunityPost>) => void;
  removePost: (id: string) => void;
  moderateComment: (postId: string, commentId: string, status: "dismissed" | "removed") => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  toast: (tone: Toast["tone"], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

interface StoreValue {
  state: AdminState;
  actions: AdminActions;
}

const AdminContext = createContext<StoreValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [demoDonations, setDemoDonations] = useState(() => getDemoDonations());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const refresh = () => setDemoDonations(getDemoDonations());
    return subscribeToDemoDonations(refresh);
  }, []);

  const toast = useCallback((tone: Toast["tone"], title: string, message?: string) => {
    const id = uid("toast");
    dispatch({ type: "toast/push", toast: { id, tone, title, message } });
    window.setTimeout(() => dispatch({ type: "toast/dismiss", id }), 5200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    dispatch({ type: "toast/dismiss", id });
  }, []);

  const runCampaignAction = useCallback(
    (id: string, action: CampaignAction, options?: { note?: string }) => {
      const campaign = stateRef.current.campaigns.find((c) => c.id === id);
      if (!campaign) return false;

      if (action === "delete") {
        const decision = evaluateDelete(campaign);
        if (!decision.allowed) {
          toast("error", "Deletion blocked", decision.message);
          return false;
        }
        dispatch({ type: "campaign/delete", id });
        toast("success", "Campaign deleted", `“${campaign.title}” was permanently removed.`);
        return true;
      }

      const transition = validateTransition(campaign, action);
      if (!transition.ok || !transition.nextStatus) {
        toast("error", "Action unavailable", transition.error);
        return false;
      }

      const stamp = nowIso();
      const eventDate = shortNow();
      const copy = actionCopy(campaign, action);

      const patch: Partial<AdminCampaign> = {};
      if (action === "publish") patch.publishedAt = stamp;
      if (action === "close") {
        patch.endedAt = stamp;
        patch.closeNote = options?.note?.trim() || "Closed by administrator.";
      }
      if (action === "cancel") {
        patch.endedAt = stamp;
        patch.cancelReason = options?.note?.trim() || "Cancelled by administrator.";
      }
      if (action === "archive") {
        patch.endedAt = campaign.endedAt ?? stamp;
        patch.archiveNote = options?.note?.trim() || "Archived by administrator.";
      }
      if (action === "restore") {
        patch.endedAt = undefined;
        patch.cancelReason = undefined;
        patch.closeNote = undefined;
        patch.archiveNote = undefined;
        patch.status = campaign.publishedAt ? "active" : "draft";
      }

      const event = {
        id: uid("evt"),
        type:
          action === "publish"
            ? ("published" as const)
            : action === "close"
              ? ("closed" as const)
              : action === "cancel"
                ? ("cancelled" as const)
                : action === "archive"
                  ? ("archived" as const)
                  : ("restored" as const),
        date: stamp,
        label:
          action === "cancel"
            ? `Cancelled — ${patch.cancelReason}`
            : action === "close"
              ? `Campaign closed — ${patch.closeNote}`
              : action === "archive"
                ? `Campaign archived — ${patch.archiveNote}`
                : `${copy.verb} by administrator`,
        by: "Younes B.",
      };

      const activity: ActivityItem = {
        id: uid("act"),
        tone: action === "cancel" ? "alert" : "system",
        title: `${copy.verb} · ${campaign.title}`,
        detail:
          action === "cancel"
            ? (patch.cancelReason ?? "")
            : `${eventDate} · ${campaign.kind === "financial" ? "Financial" : "Volunteering"} campaign`,
        at: stamp,
        route: "/admin/campaigns",
      };

      dispatch({
        type: "campaign/setStatus",
        id,
        status: action === "restore" ? (patch.status as CampaignStatus) : transition.nextStatus,
        event,
        activity,
        patch,
      });

      const preserved =
        campaign.donationCount > 0
          ? `${campaign.donationCount} donation record(s) and ${campaign.raisedAmount.toLocaleString()} MAD preserved.`
          : "History preserved.";
      const pastTense: Record<string, string> = {
        Publish: "Published",
        Close: "Closed",
        Cancel: "Cancelled",
        Archive: "Archived",
        Restore: "Restored",
      };
      toast("success", pastTense[copy.verb] ?? copy.verb, preserved);
      return true;
    },
    [toast],
  );

  const createDraftCampaign = useCallback<AdminActions["createDraftCampaign"]>(
    (input) => {
      if (!input.title.trim()) {
        toast("error", "Title required", "Give the campaign a clear title.");
        return null;
      }
      const id = uid("camp");
      const stamp = nowIso();
      const campaign: AdminCampaign = {
        id,
        kind: input.kind,
        title: input.title.trim(),
        category: input.category,
        city: input.city,
        description: input.description.trim() || "No description yet.",
        status: "draft",
        goalAmount: input.kind === "financial" ? Math.max(0, input.goalAmount) : 0,
        raisedAmount: 0,
        donationCount: 0,
        participantCount: 0,
        sessionCount: 0,
        completedSessionCount: 0,
        createdAt: stamp,
        coverImage: input.coverImage || "/images/volunteering.jpg",
        coverVideo: input.coverVideo,
        volunteerRequirements:
          input.kind === "volunteer" ? input.volunteerRequirements?.trim() : undefined,
        events: [
          {
            id: uid("evt"),
            type: "created",
            date: stamp,
            label: "Draft created by Younes B.",
            by: "Younes B.",
          },
        ],
      };
      dispatch({ type: "campaign/create", campaign });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: "system",
          title: `Draft created · ${campaign.title}`,
          detail: `${shortNow()} · awaiting publication`,
          at: stamp,
          route: "/admin/campaigns",
        },
      });
      toast("success", "Draft created", "Deletable until it receives donations or participant records.");
      return id;
    },
    [toast],
  );

  const editCampaign = useCallback<AdminActions["editCampaign"]>(
    (id, patch) => {
      dispatch({ type: "campaign/patch", id, patch });
      toast("success", "Campaign updated", patch.title ?? "Changes saved locally.");
    },
    [toast],
  );

  const createSession = useCallback<AdminActions["createSession"]>(
    (input) => {
      const session: VolunteerSession = {
        id: uid("ses"),
        campaignId: input.campaignId,
        title: input.title,
        date: input.date,
        location: input.location,
        capacity: input.capacity,
        registeredCount: 0,
        attended: 0,
        completed: false,
        status: "upcoming",
      };
      dispatch({ type: "session/create", session, campaignId: input.campaignId });
      toast("success", "Session added", `${input.title} scheduled for ${input.date}.`);
    },
    [toast],
  );

  const updateSessionStatus = useCallback<AdminActions["updateSessionStatus"]>(
    (id, status) => {
      dispatch({
        type: "session/patch",
        id,
        patch: { status, completed: status === "completed" },
      });
      toast("info", "Session updated", `Session marked ${status}.`);
    },
    [toast],
  );

  const refundDonation = useCallback<AdminActions["refundDonation"]>(
    (id, reason) => {
      const donation = stateRef.current.donations.find((d) => d.id === id);
      if (!donation) return;
      const stamp = nowIso();
      dispatch({ type: "donation/refund", id, reason, at: stamp });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: "alert",
          title: `Donation refunded (simulated) · ${donation.reference}`,
          detail: `${donation.donorName} · ${donation.amount.toLocaleString()} MAD`,
          at: stamp,
          route: "/admin/donations",
        },
      });
      toast("info", "Refund recorded (simulated)", `${donation.reference} marked refunded. Financial history preserved.`);
    },
    [toast],
  );

  const reviewVolunteerProfile = useCallback<AdminActions["reviewVolunteerProfile"]>(
    (id, decision, note) => {
      const vp = stateRef.current.volunteerProfiles.find((p) => p.id === id);
      if (!vp) return;
      dispatch({ type: "volunteerProfile/review", id, status: decision, note });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: "volunteer",
          title: `Volunteer profile ${decision.replace("_", " ")} · ${vp.fullName}`,
          detail: note || `${vp.city} · independent from campaign session requests`,
          at: nowIso(),
          route: "/admin/volunteering",
        },
      });
      toast("success", `Volunteer profile ${decision.replace("_", " ")}`, vp.fullName);
    },
    [toast],
  );

  const setAidStatus = useCallback(
    (id: string, status: AidStatus, note?: string) => {
      const req = stateRef.current.aidRequests.find((a) => a.id === id);
      if (!req) return;
      const decisionMap: Record<AidStatus, string> = {
        approved: "Approved",
        rejected: "Rejected",
        need_info: "Additional info requested",
        in_review: "Moved to Under Review",
        fulfilled: "Marked Fulfilled",
        pending: "Reopened to Pending",
      };
      const decisionLabel = decisionMap[status];
      const fullNote = note?.trim() || `${decisionLabel} by administrator.`;

      dispatch({
        type: "aid/review",
        id,
        status,
        note: fullNote,
        at: nowIso(),
        decisionLabel,
      });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: "aid",
          title: `Aid request ${decisionLabel.toLowerCase()} · ${req.reference}`,
          detail: `${req.beneficiary} · ${req.city} · ${req.amount.toLocaleString()} MAD`,
          at: nowIso(),
          route: `/admin/aid-requests/${req.id}`,
        },
      });
      toast("success", decisionLabel, `${req.beneficiary} · ${req.reference}`);
    },
    [toast],
  );

  const verifyAidDocument = useCallback<AdminActions["verifyAidDocument"]>(
    (aidId, docId, verified) => {
      dispatch({ type: "aid/verifyDoc", aidId, docId, verified });
      toast("info", verified ? "Document verified" : "Verification unchecked");
    },
    [toast],
  );

  const createDistribution = useCallback<AdminActions["createDistribution"]>(
    (input) => {
      const stamp = nowIso();
      const refNum = `DIST-26-${910 + stateRef.current.distributions.length}`;
      const status: DistributionStatus = input.distributorId ? "assigned" : "pending";
      const distribution: Distribution = {
        id: uid("dis"),
        reference: refNum,
        title: input.title,
        region: input.region,
        location: input.location,
        campaignTitle: input.campaignTitle,
        linkedRequestRef: input.linkedRequestRef,
        beneficiaryName: input.beneficiaryName,
        items: input.items,
        quantity: input.quantity,
        beneficiaries: input.beneficiaries,
        status,
        progressPct: input.distributorId ? 25 : 10,
        coordinator: "Younes B.",
        distributorId: input.distributorId,
        distributorName: input.distributorName || "Unassigned — awaiting distributor",
        plannedFor: input.plannedFor,
        timeline: [
          {
            id: uid("dt"),
            label: input.distributorId
              ? `Created & assigned to ${input.distributorName}`
              : "Created — awaiting distributor assignment",
            at: stamp,
            by: "Younes B.",
          },
        ],
      };
      dispatch({ type: "distribution/create", distribution });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: "aid",
          title: `Distribution scheduled · ${refNum}`,
          detail: `${input.title} · ${input.region}`,
          at: stamp,
          route: "/admin/distributions",
        },
      });
      toast("success", "Distribution created", `${refNum} · ${input.title}`);
    },
    [toast],
  );

  const setDistributionStatus = useCallback(
    (id: string, status: DistributionStatus, note?: string) => {
      const dist = stateRef.current.distributions.find((d) => d.id === id);
      if (!dist) return;
      const progressMap: Record<DistributionStatus, number> = {
        pending: 10,
        preparing: 25,
        assigned: 30,
        in_transit: 65,
        in_progress: 65,
        delivered: 100,
        verified: 100,
        issue: Math.min(dist.progressPct, 70),
        cancelled: 0,
      };
      const label = status.replace(/_/g, " ");
      dispatch({
        type: "distribution/setStatus",
        id,
        status,
        progressPct: progressMap[status],
        note,
        timelineEntry: {
          id: uid("dt"),
          label: note ? `${label}: ${note}` : `Status updated to ${label}`,
          at: nowIso(),
          by: "Younes B.",
        },
      });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: status === "issue" ? "alert" : "aid",
          title: `${dist.reference} · ${label}`,
          detail: `${dist.title} · ${dist.region}`,
          at: nowIso(),
          route: "/admin/distributions",
        },
      });
      toast(
        status === "issue" ? "info" : "success",
        `Distribution ${label}`,
        `${dist.reference} · ${dist.title}`,
      );
    },
    [toast],
  );

  const assignDistributor = useCallback<AdminActions["assignDistributor"]>(
    (id, distributorId, distributorName) => {
      dispatch({
        type: "distribution/assign",
        id,
        distributorId,
        distributorName,
        timelineEntry: {
          id: uid("dt"),
          label: `Assigned to distributor ${distributorName}`,
          at: nowIso(),
          by: "Younes B.",
        },
      });
      toast("success", "Distributor assigned", distributorName);
    },
    [toast],
  );

  const setApplicationStatus = useCallback(
    (id: string, status: "approved" | "rejected", reason?: string) => {
      const app = stateRef.current.applications.find((a) => a.id === id);
      if (!app) return;
      dispatch({ type: "application/setStatus", id, status, reason });
      dispatch({
        type: "activity/prepend",
        item: {
          id: uid("act"),
          tone: "volunteer",
          title: `Participation ${status} · ${app.name}`,
          detail: `${app.sessionTitle} · ${app.campaignTitle}`,
          at: nowIso(),
          route: "/admin/volunteering",
        },
      });
      toast("success", `Participation ${status}`, `${app.name} → ${app.sessionTitle}`);
    },
    [toast],
  );

  const setParticipationAttendance = useCallback<AdminActions["setParticipationAttendance"]>(
    (id, attendance) => {
      const app = stateRef.current.applications.find((a) => a.id === id);
      dispatch({ type: "application/setAttendance", id, attendance });
      toast(
        "success",
        "Attendance updated",
        `${app?.name ?? "Volunteer"} marked ${attendance.replace("_", " ")}`,
      );
    },
    [toast],
  );

  const createStaffUser = useCallback<AdminActions["createStaffUser"]>(
    (input) => {
      const stamp = new Date().toISOString().slice(0, 10);
      const user: AdminUser = {
        id: uid("u"),
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone.trim() || "+212 661-000-000",
        city: input.city,
        role: input.role,
        status: "active",
        joinedAt: stamp,
        verified: true,
        contribution:
          input.role === "distributor" ? "Newly onboarded distributor" : "Newly added administrator",
      };
      dispatch({ type: "user/create", user });
      toast(
        "success",
        `${input.role === "distributor" ? "Distributor" : "Administrator"} profile added to preview`,
        `${user.name} (${user.email}) · credentials are not stored in this local prototype.`,
      );
    },
    [toast],
  );

  const patchUser = useCallback(
    (id: string, patch: Partial<AdminUser>) => {
      dispatch({ type: "user/patch", id, patch });
      const user = stateRef.current.users.find((u) => u.id === id);
      toast("success", "User updated", `${user?.name ?? "User"} · changes saved locally`);
    },
    [toast],
  );

  const createPost = useCallback<AdminActions["createPost"]>(
    (input) => {
      const stamp = nowIso();
      const post: CommunityPost = {
        id: uid("p"),
        author: "Younes Belkacem",
        authorRole: "Administrator",
        city: input.city || "Rabat",
        category: input.category || "Announcement",
        mediaType: input.mediaType,
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        status: input.status,
        featured: Boolean(input.featured),
        likes: 0,
        comments: 0,
        reports: 0,
        publishedAt: stamp,
        image: input.image || (input.mediaType !== "text" ? "/images/volunteering.jpg" : undefined),
        videoUrl: input.videoUrl,
        galleryUrls: input.galleryUrls,
      };
      dispatch({ type: "post/create", post });
      toast(
        "success",
        input.status === "published" ? "Post published" : "Draft saved",
        post.title,
      );
    },
    [toast],
  );

  const patchPost = useCallback(
    (id: string, patch: Partial<CommunityPost>) => {
      dispatch({ type: "post/patch", id, patch });
      const post = stateRef.current.posts.find((p) => p.id === id);
      toast("success", "Post updated", post?.title);
    },
    [toast],
  );

  const removePost = useCallback(
    (id: string) => {
      const post = stateRef.current.posts.find((p) => p.id === id);
      dispatch({ type: "post/remove", id });
      toast("info", "Post deleted", post?.title);
    },
    [toast],
  );

  const moderateComment = useCallback<AdminActions["moderateComment"]>(
    (postId, commentId, status) => {
      dispatch({ type: "post/moderateComment", postId, commentId, status });
      toast("info", `Comment ${status}`);
    },
    [toast],
  );

  const markNotificationRead = useCallback((id: string) => {
    dispatch({ type: "notification/read", id });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    dispatch({ type: "notification/readAll" });
    toast("info", "All notifications marked read");
  }, [toast]);

  const updateSettings = useCallback<AdminActions["updateSettings"]>(
    (patch) => {
      dispatch({ type: "settings/update", patch });
      toast("success", "Settings updated");
    },
    [toast],
  );

  const actions = useMemo<AdminActions>(
    () => ({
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
    }),
    [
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
    ],
  );

  const viewState = useMemo(
    () => ({ ...state, donations: [...demoDonations, ...state.donations] }),
    [state, demoDonations],
  );
  const value = useMemo<StoreValue>(() => ({ state: viewState, actions }), [viewState, actions]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): StoreValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside <AdminProvider>");
  return ctx;
}
