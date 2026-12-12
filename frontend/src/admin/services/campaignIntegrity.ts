import type {
  AdminCampaign,
  CampaignAction,
  CampaignStatus,
} from "../types";

/**
 * CAMPAIGN INTEGRITY RULES
 * -----------------------------------------------------------------------
 * Campaigns are real humanitarian initiatives. Their financial history and
 * public transparency are protected.
 *
 * These functions are the single source of truth used by the UI *and* by the
 * reducer, so a forbidden action cannot be triggered from anywhere in the
 * prototype. The Laravel backend MUST enforce the same rules again.
 *
 *  • A financial campaign that has received at least one donation can never
 *    be permanently deleted — the donors' contributions must stay traceable.
 *  • A volunteering campaign with registered participants or completed
 *    sessions can never be permanently deleted — participation and attendance
 *    history must be preserved.
 *  • Closing / cancelling / archiving never erases donations, receipts or
 *    collected amounts. Those campaigns remain in the historical list.
 */

export const PROTECTED_STATUS_LABEL: Record<CampaignStatus, string> = {
  draft: "Draft",
  active: "Active",
  closed: "Closed",
  cancelled: "Cancelled",
  archived: "Archived",
};

export type DeleteBlockReason = "donations" | "participants" | "sessions";

export interface DeleteDecision {
  /** true → the permanent delete action may be offered (confirmation still required). */
  allowed: boolean;
  reason?: DeleteBlockReason;
  /** Short line shown next to the disabled Delete action. */
  short: string;
  /** Full explanation shown in the confirmation dialog / tooltip. */
  message: string;
}

function hasDonations(c: AdminCampaign): boolean {
  return c.kind === "financial" && c.donationCount > 0;
}

function hasParticipation(c: AdminCampaign): boolean {
  return c.kind === "volunteer" && c.participantCount > 0;
}

function hasSessions(c: AdminCampaign): boolean {
  return c.kind === "volunteer" && c.completedSessionCount > 0;
}

/**
 * The definitive deletion decision for a campaign.
 * Financial records and participation history are never destructively erased.
 */
export function evaluateDelete(c: AdminCampaign): DeleteDecision {
  if (hasDonations(c)) {
    return {
      allowed: false,
      reason: "donations",
      short: "Protected by donation history",
      message: `This campaign has received ${c.donationCount} donation${c.donationCount > 1 ? "s" : ""} and cannot be deleted. Donor contributions must remain traceable. You can close, cancel or archive it instead — donations and receipts are always preserved.`,
    };
  }

  if (hasParticipation(c) || hasSessions(c)) {
    const parts: string[] = [];
    if (hasParticipation(c)) {
      parts.push(`${c.participantCount} registered participant${c.participantCount > 1 ? "s" : ""}`);
    }
    if (hasSessions(c)) {
      parts.push(`${c.completedSessionCount} completed session${c.completedSessionCount > 1 ? "s" : ""}`);
    }
    return {
      allowed: false,
      reason: hasParticipation(c) ? "participants" : "sessions",
      short: "Protected by participation history",
      message: `This campaign has ${parts.join(" and ")} and cannot be deleted. Participation and attendance history must be preserved. You can close or archive it instead.`,
    };
  }

  return {
    allowed: true,
    short: "No records attached",
    message:
      "This campaign has no donations, participants or completed sessions attached. It can be permanently deleted — this cannot be undone.",
  };
}

/** Convenience flag used to render the Delete action. */
export function canDeleteCampaign(c: AdminCampaign): boolean {
  return evaluateDelete(c).allowed;
}

/**
 * Actions currently available for a campaign, respecting both the status
 * machine and the integrity rules.
 */
export function availableActions(c: AdminCampaign): CampaignAction[] {
  const actions: CampaignAction[] = [];

  switch (c.status) {
    case "draft":
      actions.push("publish");
      break;
    case "active":
      actions.push("close", "cancel", "archive");
      break;
    case "closed":
      actions.push("archive", "restore");
      break;
    case "cancelled":
      actions.push("archive", "restore");
      break;
    case "archived":
      actions.push("restore");
      break;
  }

  if (evaluateDelete(c).allowed) actions.push("delete");
  return actions;
}

export function isActionAvailable(c: AdminCampaign, a: CampaignAction): boolean {
  return availableActions(c).includes(a);
}

/** Cancel always requires a written administrative explanation. */
export function requiresReason(a: CampaignAction): boolean {
  return a === "cancel";
}

export interface ActionCopy {
  verb: string;
  title: string;
  message: string;
  confirmLabel: string;
  tone: "danger" | "primary" | "neutral";
}

/**
 * Confirmation copy for every campaign action. Deleting always carries the
 * strongest warning; closing/cancelling explain that records are preserved.
 */
export function actionCopy(c: AdminCampaign, action: CampaignAction): ActionCopy {
  const name = `“${c.title}”`;

  switch (action) {
    case "delete":
      return {
        verb: "Delete",
        title: `Permanently delete ${name}?`,
        message:
          "This removes the campaign from the prototype list. This action cannot be undone.",
        confirmLabel: "Delete permanently",
        tone: "danger",
      };
    case "close":
      return {
        verb: "Close",
        title: `Close ${name}?`,
        message:
          "Closing stops new donations and applications. The collected amount, every donation and every receipt stay visible in the historical campaigns list.",
        confirmLabel: "Close campaign",
        tone: "primary",
      };
    case "cancel":
      return {
        verb: "Cancel",
        title: `Cancel ${name}?`,
        message:
          "Cancelling marks the campaign as ended early. Donations and transaction records are never erased — you must provide an administrative explanation that will be kept on the record.",
        confirmLabel: "Cancel campaign",
        tone: "danger",
      };
    case "archive":
      return {
        verb: "Archive",
        title: `Archive ${name}?`,
        message:
          "Archiving hides the campaign from the active list while keeping its full financial and participation history accessible.",
        confirmLabel: "Archive",
        tone: "neutral",
      };
    case "restore":
      return {
        verb: "Restore",
        title: `Restore ${name}?`,
        message: "The campaign returns to the list with its status and history unchanged.",
        confirmLabel: "Restore",
        tone: "primary",
      };
    case "publish":
      return {
        verb: "Publish",
        title: `Publish ${name}?`,
        message:
          "The campaign becomes visible on the public site. Donations can then be received — after that, deletion will be permanently forbidden.",
        confirmLabel: "Publish",
        tone: "primary",
      };
  }
}

export interface TransitionResult {
  ok: boolean;
  nextStatus?: CampaignStatus;
  error?: string;
}

/**
 * Validates a status transition. Used by the store so that even a
 * programmatic call cannot violate the rules.
 */
export function validateTransition(
  c: AdminCampaign,
  action: CampaignAction,
): TransitionResult {
  if (!isActionAvailable(c, action)) {
    if (action === "delete" && !evaluateDelete(c).allowed) {
      return { ok: false, error: evaluateDelete(c).message };
    }
    return { ok: false, error: `“${PROTECTED_STATUS_LABEL[c.status]}” campaigns cannot perform this action.` };
  }

  const next: Record<CampaignAction, CampaignStatus> = {
    publish: "active",
    close: "closed",
    cancel: "cancelled",
    archive: "archived",
    restore: c.publishedAt ? "active" : "draft",
    delete: "draft",
  };

  return { ok: true, nextStatus: next[action] };
}

/** Historical campaigns: ended but fully preserved. */
export function isHistorical(c: AdminCampaign): boolean {
  return c.status === "closed" || c.status === "cancelled" || c.status === "archived";
}
