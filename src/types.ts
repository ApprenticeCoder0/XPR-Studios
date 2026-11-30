export enum UserRole {
  GUEST = 0,
  USER = 1,
  PARTNERSHIP = 2,
  STAFF_INITIATE = 3,
  STAFF_SENIOR = 4,
  STAFF_EXECUTIVE = 5,
  STAFF_HEAD = 6,
  ADMIN = 7,
}

export interface UserPortfolioItem {
  name: string;
  role: string;
  views: string;
}

export interface UserSocialLink {
  name: string;
  connected: boolean;
  value: string;
}

export interface UserPrivacySettings {
  isPublic: boolean;
  showPortfolio: boolean;
  showStats: boolean;
  showBadges: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  role: UserRole;
  profilePicture?: string;
  bio?: string;
  themeColor?: string;
  activityStatus?: boolean;
  privacy?: UserPrivacySettings;
  portfolio?: UserPortfolioItem[];
  socials?: UserSocialLink[];
  badges?: string[];
  isTestSession?: boolean;
}

export enum TicketSituation {
  NOT_VISUALIZED = "Not visualized",
  VISUALIZED = "Visualized",
  PENDING = "Pending",
  COMMUNICATION_PHASE = "Communication Phase",
  STAFF_DISCUSSION = "Staff Discussion",
  RESOLVED = "Resolved",
}

export enum TicketGrade {
  NOT_VERY_IMPORTANT = "Not Very Important",
  NORMAL = "Normal",
  POTENTIALLY_IMPORTANT = "Potentially Important",
  URGENT = "Urgent",
}

export enum TicketTime {
  VERY_EARLY = "Very Early",
  NORMAL_TIME = "Normal Time",
  TOO_LATE = "Too Late",
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  authorId: string;
  category: string;
  createdAt: string;
  updatedAt?: string;
  situation: TicketSituation;
  grade: TicketGrade;
  time: TicketTime;
  staffResponse?: string;
  assignedStaffId?: string;
}

export interface BanRecord {
  id: string;
  username: string;
  reason: string;
  date: string;
  status: "Active" | "Permanent" | "Appealed" | "Lifted";
  appealable: boolean;
  issuedBy: string;
}

export interface SiteConfig {
  maintenanceMode: boolean;
  maxPlayers: number;
  globalMultiplier: number;
  serverLocked: boolean;
  whitelistEnforced: boolean;
  globalChatMute: boolean;
  siteTheme?: string;
  siteAccentColor?: string;
  siteBackdrop?: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}
