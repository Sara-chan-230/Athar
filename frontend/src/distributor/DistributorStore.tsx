import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import {
  distributorProfile,
  mockDistributorDistributions,
  mockDistributorNotifications,
} from "./data/mockDistributor";
import type {
  DeliveryStatus,
  DistributorDistribution,
  DistributorNotification,
  DistributorProfile,
} from "./types";

interface DistributorStoreValue {
  profile: DistributorProfile;
  distributions: DistributorDistribution[];
  notifications: DistributorNotification[];
  updateProfile: (patch: Partial<DistributorProfile>) => void;
  updateStatus: (id: string, status: DeliveryStatus, note?: string) => void;
  updateDeliveredQuantity: (id: string, itemId: string, delivered: number) => void;
  confirmDelivery: (id: string, note: string, proofName?: string) => void;
  reportIssue: (id: string, issue: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toasts: DistributorToast[];
  toast: (tone: DistributorToast["tone"], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

export interface DistributorToast {
  id: string;
  tone: "success" | "error" | "info";
  title: string;
  message?: string;
}

const DistributorContext = createContext<DistributorStoreValue | null>(null);

export function DistributorProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(distributorProfile);
  const [distributions, setDistributions] = useState(mockDistributorDistributions);
  const [notifications, setNotifications] = useState(mockDistributorNotifications);
  const [toasts, setToasts] = useState<DistributorToast[]>([]);

  const toast = useCallback((tone: DistributorToast["tone"], title: string, message?: string) => {
    const id = `dist-toast-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setToasts((current) => [...current.slice(-2), { id, tone, title, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo<DistributorStoreValue>(() => ({
    profile,
    distributions,
    notifications,
    updateProfile: (patch) => setProfile((current) => ({ ...current, ...patch })),
    updateStatus: (id, status, note) =>
      setDistributions((current) =>
        current.map((distribution) =>
          distribution.id === id
            ? {
                ...distribution,
                status,
                note: note ?? distribution.note,
                progress:
                  status === "awaiting_pickup"
                    ? 20
                    : status === "assigned"
                      ? 15
                      : status === "picked_up"
                        ? 35
                        : status === "in_progress"
                          ? 62
                          : status === "delivered"
                            ? 82
                            : status === "awaiting_validation"
                              ? 92
                              : status === "completed"
                                ? 100
                                : distribution.progress,
              }
            : distribution,
        ),
      ),
    updateDeliveredQuantity: (id, itemId, delivered) =>
      setDistributions((current) =>
        current.map((distribution) =>
          distribution.id === id
            ? {
                ...distribution,
                items: distribution.items.map((item) =>
                  item.id === itemId
                    ? { ...item, delivered: Math.max(0, Math.min(delivered, item.expected)) }
                    : item,
                ),
              }
            : distribution,
        ),
      ),
    confirmDelivery: (id, note, proofName) =>
      setDistributions((current) =>
        current.map((distribution) =>
          distribution.id === id
            ? {
                ...distribution,
                status: "awaiting_validation",
                progress: 92,
                validationStatus: "pending",
                note,
                proofUrl: proofName ? `/proofs/${proofName}` : distribution.proofUrl,
              }
            : distribution,
        ),
      ),
    reportIssue: (id, issue) =>
      setDistributions((current) =>
        current.map((distribution) =>
          distribution.id === id
            ? { ...distribution, status: "issue", note: issue, progress: distribution.progress }
            : distribution,
        ),
      ),
    markNotificationRead: (id) =>
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id ? { ...notification, read: true } : notification,
        ),
      ),
    markAllNotificationsRead: () =>
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, read: true })),
      ),
    toasts,
    toast,
    dismissToast,
  }), [profile, distributions, notifications, toasts, toast, dismissToast]);

  return <DistributorContext.Provider value={value}>{children}</DistributorContext.Provider>;
}

export function useDistributor() {
  const context = useContext(DistributorContext);
  if (!context) throw new Error("useDistributor must be used within DistributorProvider");
  return context;
}
