export type AnnouncementCategory =
  | "General Update"
  | "Maintenance"
  | "Rent Notice"
  | "House Rules"
  | "Urgent";

export interface OwnerAnnouncementItem {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  targetAudience: string;
  recipientCount: number;
  propertyName: string;
  createdAt: string;
}

export const CATEGORIES: AnnouncementCategory[] = [
  "General Update",
  "Maintenance",
  "Rent Notice",
  "House Rules",
  "Urgent",
];

export interface QuickTemplateItem {
  label: string;
  category: AnnouncementCategory;
  title: string;
  message: string;
}

export const QUICK_TEMPLATES: QuickTemplateItem[] = [
  {
    label: "Water Maintenance",
    category: "Maintenance",
    title: "Water Tank Cleaning & Maintenance",
    message:
      "Water supply will be temporarily interrupted tomorrow from 10:00 AM to 1:00 PM for scheduled tank cleaning. Please store sufficient water in advance.",
  },
  {
    label: "Rent Reminder",
    category: "Rent Notice",
    title: "Monthly Rent Due Reminder",
    message:
      "Friendly reminder: Monthly rent for the upcoming billing cycle is due by the 5th. Kindly submit payments through the app or UPI to avoid late fees.",
  },
  {
    label: "Quiet Hours",
    category: "House Rules",
    title: "Hostel Quiet Hours & Decorum",
    message:
      "Please observe quiet hours strictly from 10:30 PM to 6:00 AM to allow all residents uninterrupted study and rest time.",
  },
  {
    label: "Wi-Fi Maintenance",
    category: "Maintenance",
    title: "High-Speed Wi-Fi Router Upgrades",
    message:
      "Our ISP is performing router network upgrades between 2:00 PM and 4:00 PM today. Wi-Fi may briefly drop during this maintenance window.",
  },
  {
    label: "Festival Greeting",
    category: "General Update",
    title: "Warm Festive Greetings & Kitchen Timings",
    message:
      "Wishing everyone a festive season! Special meals will be served, and common areas will be decorated. Feel free to join celebrations.",
  },
];

export const STORAGE_KEY_PREFIX = "@rennto_owner_announcements_v1_";

export function getCategoryColors(cat: AnnouncementCategory): { bg: string; text: string } {
  switch (cat) {
    case "Maintenance":
      return { bg: "#EFF6FF", text: "#1D4ED8" };
    case "Rent Notice":
      return { bg: "#FEF3C7", text: "#B45309" };
    case "House Rules":
      return { bg: "#F3E8FF", text: "#7E22CE" };
    case "Urgent":
      return { bg: "#FEE2E2", text: "#DC2626" };
    case "General Update":
    default:
      return { bg: "#ECFDF5", text: "#047857" };
  }
}
