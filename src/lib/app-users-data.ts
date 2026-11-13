export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  dateJoined: string;
  lastActivity: string;
  totalOrders: number;
  status: "Active" | "New" | "Inactive";
  avatarInitials: string;
  avatarColorBg: string;
  avatarColorText: string;
}

export function getStoredAppUsers(): AppUser[] {
  return [];
}
