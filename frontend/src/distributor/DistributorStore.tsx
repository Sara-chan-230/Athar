import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getAuthUser, persistAuthUser } from "../services/authService";
import {
  changeDistributorPassword,
  fetchDistributionProof,
  fetchDistributorWorkspace,
  markAllDistributorNotificationsRead,
  markDistributorNotificationRead,
  reportDistributionIssue,
  saveDeliveredItems,
  saveDeliveredQuantity as persistDeliveredQuantity,
  saveDistributorNotificationPreferences,
  submitDeliveryProof,
  transitionDistribution,
  updateDistributorProfile,
  type DistributorNotificationPreferences,
} from "./distributorApi";
import type {
  DistributorDistribution,
  DistributorNotification,
  DistributorProfile,
} from "./types";

interface DistributorStoreValue {
  loading: boolean;
  profile: DistributorProfile;
  distributions: DistributorDistribution[];
  notifications: DistributorNotification[];
  notificationPreferences: DistributorNotificationPreferences;
  cities: Array<{ id: number; name: string }>;
  updateProfile: (patch: Partial<DistributorProfile>) => Promise<void>;
  updateStatus: (id: string, status: "accepted" | "picked_up" | "in_progress" | "delivered", note?: string) => Promise<void>;
  updateDeliveredQuantity: (id: string, itemId: string, delivered: number) => void;
  saveDeliveredQuantity: (id: string, itemId: string, delivered: number) => Promise<void>;
  confirmDelivery: (id: string, note: string, proof: File) => Promise<void>;
  reportIssue: (id: string, issue: string) => Promise<void>;
  updateNotificationPreferences: (preferences: DistributorNotificationPreferences) => Promise<void>;
  updatePassword: (currentPassword: string, password: string) => Promise<boolean>;
  fetchProofUrl: (distributionId: string, proofId: string) => Promise<string>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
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

const initialProfile: DistributorProfile = {
  name: "",
  email: "",
  phone: "",
  city: "",
  cityId: null,
  address: "",
  employeeId: "",
  vehicle: "",
  status: "active",
};

const initialPreferences: DistributorNotificationPreferences = {
  deliveryAssignments: true,
  scheduleChanges: true,
  issueResponses: true,
  validationUpdates: true,
};

const DistributorContext = createContext<DistributorStoreValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export function DistributorProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(initialProfile);
  const [distributions, setDistributions] = useState<DistributorDistribution[]>([]);
  const [notifications, setNotifications] = useState<DistributorNotification[]>([]);
  const [notificationPreferences, setNotificationPreferences] = useState(initialPreferences);
  const [cities, setCities] = useState<Array<{ id: number; name: string }>>([]);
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

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const workspace = await fetchDistributorWorkspace();
      setProfile(workspace.profile);
      setDistributions(workspace.distributions);
      setNotifications(workspace.notifications);
      setNotificationPreferences(workspace.notificationPreferences);
      setCities(workspace.cities);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh().catch((error: unknown) => {
      toast("error", "Could not load distributor workspace", errorMessage(error));
    });
  }, [refresh, toast]);

  const perform = useCallback(async (
    successTitle: string,
    operation: () => Promise<void>,
    successMessage?: string,
  ): Promise<boolean> => {
    try {
      await operation();
      await refresh();
      toast("success", successTitle, successMessage);
      return true;
    } catch (error) {
      toast("error", "Action failed", errorMessage(error));
      return false;
    }
  }, [refresh, toast]);

  const value = useMemo<DistributorStoreValue>(() => ({
    loading,
    profile,
    distributions,
    notifications,
    notificationPreferences,
    cities,
    updateProfile: async (patch) => {
      const updatedProfile = { ...profile, ...patch };
      await perform("Profile updated", async () => {
        await updateDistributorProfile(updatedProfile);
        const authUser = getAuthUser();
        if (authUser) {
          persistAuthUser({
            ...authUser,
            full_name: updatedProfile.name,
            email: updatedProfile.email,
            phone: updatedProfile.phone,
            city: updatedProfile.city,
          }, true);
        }
      }, "Your profile changes were saved.");
    },
    updateStatus: async (id, status, note) => {
      await perform("Distribution updated", () => transitionDistribution(id, status, note));
    },
    updateDeliveredQuantity: (id, itemId, delivered) => {
      setDistributions((current) => current.map((distribution) =>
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
      ));
    },
    saveDeliveredQuantity: async (id, itemId, delivered) => {
      await perform("Quantity saved", () => persistDeliveredQuantity(id, itemId, delivered));
    },
    confirmDelivery: async (id, note, proof) => {
      const distribution = distributions.find((item) => item.id === id);
      if (!distribution) {
        toast("error", "Delivery not found", "Refresh the dashboard and try again.");
        return;
      }
      await perform("Delivery submitted", async () => {
        await saveDeliveredItems(id, distribution.items);
        await submitDeliveryProof(id, proof, note);
      }, `${distribution.reference} is awaiting administrator validation.`);
    },
    reportIssue: async (id, issue) => {
      await perform("Issue report submitted", () => reportDistributionIssue(id, issue));
    },
    updateNotificationPreferences: async (preferences) => {
      await perform("Preferences saved", () => saveDistributorNotificationPreferences(preferences));
    },
    updatePassword: async (currentPassword, password) => {
      return perform("Password updated", () => changeDistributorPassword(currentPassword, password));
    },
    fetchProofUrl: fetchDistributionProof,
    markNotificationRead: async (id) => {
      await perform("Notification updated", () => markDistributorNotificationRead(id));
    },
    markAllNotificationsRead: async () => {
      await perform("Notifications updated", markAllDistributorNotificationsRead);
    },
    toasts,
    toast,
    dismissToast,
  }), [
    loading,
    profile,
    distributions,
    notifications,
    notificationPreferences,
    cities,
    perform,
    toasts,
    toast,
    dismissToast,
  ]);

  return <DistributorContext.Provider value={value}>{children}</DistributorContext.Provider>;
}

export function useDistributor() {
  const context = useContext(DistributorContext);
  if (!context) throw new Error("useDistributor must be used within DistributorProvider");
  return context;
}
