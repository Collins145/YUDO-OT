import { apiJson } from "./restClient";

export type LandlordNotification = {
  id: string;
  kind: string;
  text: string;
  channels: string;
  unread: boolean;
  created_at: string;
};

/** Fetch notifications for the signed-in landlord, newest first. */
export async function fetchLandlordNotifications(): Promise<
  LandlordNotification[]
> {
  try {
    return await apiJson<LandlordNotification[]>("/notifications/", {
      auth: true,
    });
  } catch (error) {
    if (error instanceof Error) {
      console.warn("Could not load landlord notifications:", error.message);
    }
    return [];
  }
}

/** Mark a single notification as read. */
export async function markNotificationRead(id: string): Promise<void> {
  try {
    await apiJson(`/notifications/${id}/read/`, { method: "POST", auth: true });
  } catch {
    // non-critical
  }
}

/** Mark all of the landlord's notifications as read. */
export async function markAllNotificationsRead(): Promise<void> {
  try {
    await apiJson("/notifications/read-all/", { method: "POST", auth: true });
  } catch {
    // non-critical
  }
}
