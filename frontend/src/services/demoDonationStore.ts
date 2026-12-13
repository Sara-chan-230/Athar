import type { DonationRecord } from "../admin/types";

const STORAGE_KEY = "athar.demo-donations";
const CHANGE_EVENT = "athar:demo-donations-change";

function isDemoDonation(value: unknown): value is DonationRecord {
  if (!value || typeof value !== "object") return false;
  const donation = value as Partial<DonationRecord>;
  return donation.status === "demo" &&
    donation.method === "demo" &&
    typeof donation.id === "string" &&
    typeof donation.reference === "string" &&
    typeof donation.campaignId === "string" &&
    typeof donation.campaignTitle === "string" &&
    typeof donation.donorName === "string" &&
    typeof donation.donorEmail === "string" &&
    typeof donation.amount === "number" &&
    typeof donation.date === "string";
}

export function getDemoDonations(): DonationRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Stored demo donations are not a list.");
    return parsed.filter(isDemoDonation);
  } catch (error) {
    console.error("Could not read local demo donation records.", error);
    return [];
  }
}

export function saveDemoDonation(donation: DonationRecord): void {
  if (!isDemoDonation(donation) || donation.amount <= 0 || !Number.isFinite(donation.amount)) {
    throw new Error("The demo donation record is incomplete or invalid.");
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  const parsed: unknown = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(parsed)) {
    throw new Error("Saved demo donation records could not be read. Nothing was changed.");
  }
  const existing = parsed.filter(isDemoDonation);
  if (existing.some((item) => item.reference === donation.reference)) {
    throw new Error("This donation reference has already been submitted.");
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing, donation]));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToDemoDonations(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
