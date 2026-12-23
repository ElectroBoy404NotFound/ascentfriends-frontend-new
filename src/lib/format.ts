import { format, formatDistanceToNow, parseISO } from "date-fns";
import type { ExamType, MaterialCategory } from "@/lib/types";

export function fmtDate(iso: string | null | undefined, pattern = "d MMM yyyy") {
  if (!iso) return "—";
  try {
    return format(parseServer(iso), pattern);
  } catch {
    return iso;
  }
}

export const fmtDateTime = (iso: string | null | undefined) => fmtDate(iso, "d MMM yyyy, HH:mm");
const parseServer = (iso: string) => parseISO(/T[\d:.]+$/.test(iso) ? `${iso}Z` : iso);

export function fmtAgo(iso: string | null | undefined) {
  if (!iso) return "";
  try {
    return formatDistanceToNow(parseServer(iso), { addSuffix: true });
  } catch {
    return iso;
  }
}

export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const CATEGORY_LABELS: Record<MaterialCategory, string> = {
  NOTES: "Notes",
  SUMS: "Sums",
  REFERENCE: "Reference",
  OTHER: "Other",
};

export const CATEGORY_STYLES: Record<MaterialCategory, string> = {
  NOTES: "bg-[#e7f1ff] text-[#0a58ca]",
  SUMS: "bg-[#d1e7dd] text-[#0f5132]",
  REFERENCE: "bg-[#fff3cd] text-[#664d03]",
  OTHER: "bg-[#e9ecef] text-[#495057]",
};

export const EXAM_LABELS: Record<ExamType, string> = {
  MAINS: "Mains", 
  ADV: "Advance", 
  SPEED: "Speedtest", 
  IPE: "IPE", 
  OTHER: "Other"
};

export const AUDIT_ACTIONS = [
  "USER_SIGNUP", "USER_LOGIN", "USER_LOGIN_FAILED", "USER_LOGOUT", "TOKEN_REFRESHED",
  "PASSWORD_RESET_REQUESTED", "PASSWORD_RESET_COMPLETED", "ADMIN_USER_UPDATED", "ADMIN_USER_DELETED",
  "SUBJECT_CREATED", "SUBJECT_UPDATED", "SUBJECT_DELETED", "CHAPTER_CREATED", "CHAPTER_UPDATED", "CHAPTER_DELETED",
  "MATERIAL_CREATED", "MATERIAL_UPDATED", "MATERIAL_DELETED", "MATERIAL_FILE_ADDED", "MATERIAL_FILE_REMOVED",
  "TESTPAPER_CREATED", "TESTPAPER_UPDATED", "TESTPAPER_DELETED", "TESTPAPER_PAGES_ADDED", "TESTPAPER_PAGE_REMOVED",
  "DRAWING_CREATED", "DRAWING_UPDATED", "DRAWING_DELETED",
];

export function actionTone(action: string) {
  if (action.endsWith("DELETED") || action.endsWith("REMOVED") || action.includes("FAILED")) return "bg-[#f8d7da] text-[#842029]";
  if (action.endsWith("CREATED") || action.endsWith("ADDED") || action === "USER_SIGNUP") return "bg-[#d1e7dd] text-[#0f5132]";
  if (action.startsWith("ADMIN")) return "bg-[#fff3cd] text-[#664d03]";
  if (action.endsWith("UPDATED")) return "bg-[#e7f1ff] text-[#0a58ca]";
  return "bg-[#e9ecef] text-[#495057]";
}
