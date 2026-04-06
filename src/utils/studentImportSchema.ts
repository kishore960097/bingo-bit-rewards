import { normalizeEmail } from "../services/authHelpers";

export const STUDENT_IMPORT_COLUMNS = {
  studentName: "studentName",
  studentEmail: "studentEmail",
  rollNo: "rollNo",
  department: "department",
  batch: "batch",
  year: "year",
  mentorName: "mentorName",
  mentorEmail: "mentorEmail",
  status: "status",
} as const;

export type StudentImportRow = {
  studentName: string;
  studentEmail: string;
  rollNo: string;
  department: string;
  batch: string;
  year: number;
  mentorName: string;
  mentorEmail: string;
  status: "active" | "inactive";
};

export function normalizeStudentImportRow(input: Partial<Record<keyof typeof STUDENT_IMPORT_COLUMNS, unknown>>): StudentImportRow {
  return {
    studentName: String(input.studentName || "").trim(),
    studentEmail: normalizeEmail(String(input.studentEmail || "")),
    rollNo: String(input.rollNo || "").trim().toUpperCase(),
    department: String(input.department || "").trim().toUpperCase(),
    batch: String(input.batch || "").trim(),
    year: Math.max(1, Math.min(4, Number(input.year || 1) || 1)),
    mentorName: String(input.mentorName || "").trim(),
    mentorEmail: normalizeEmail(String(input.mentorEmail || "")),
    status: String(input.status || "active").trim().toLowerCase() === "inactive" ? "inactive" : "active",
  };
}
