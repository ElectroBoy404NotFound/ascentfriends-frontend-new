// Hand-written mirrors of the Spring Boot response/request records (me.nikunjdoke.nidofy.*).

export interface UserSummary {
  id: number;
  username: string;
  fullname: string | null;
}

export interface User {
  id: number;
  fullname: string | null;
  username: string;
  email: string | null;
  verified: boolean;
  rollNumber: string | null;
  verificationCode: string | null;
  enabled: boolean;
  admin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  expiresIn: number;
}

export interface Paged<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Chapter {
  id: number;
  subjectId: number;
  subjectName: string;
  chapterNumber: number;
  title: string;
  description: string | null;
  materialCount: number;
  createdBy: UserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: number;
  name: string;
  description: string | null;
  chapterCount: number;
  testPaperCount: number;
  createdBy: UserSummary | null;
  createdAt: string;
  updatedAt: string;
  chapters: Chapter[] | null;
}

export type MaterialCategory = "NOTES" | "SUMS" | "REFERENCE" | "OTHER";

export interface FileInfo {
  id: number;
  name: string;
  contentType: string;
  sizeBytes: number;
  url: string;
  uploadedAt: string;
}

export interface Material {
  id: number;
  chapterId: number;
  chapterTitle: string;
  subjectId: number;
  subjectName: string;
  chapters: { id: number; chapterNumber: number; title: string; subjectId: number; subjectName: string }[];
  title: string;
  description: string | null;
  hasText: boolean;
  textContent: string | null;
  category: MaterialCategory;
  uploadedBy: UserSummary | null;
  files: FileInfo[];
  createdAt: string;
  updatedAt: string;
}

export type ExamType = "MAINS" | "ADV" | "SPEED" | "IPE" | "OTHER";
export type PageKind = "QUESTION_PAPER" | "SOLUTION_KEY";

export interface TestPaperPage {
  id: number;
  kind: PageKind;
  pageNumber: number;
  file: FileInfo;
}

export interface TestPaper {
  id: number;
  subjectId: number;
  subjectName: string;
  title: string;
  examType: ExamType;
  academicYear: string | null;
  examDate: string | null;
  maxMarks: number | null;
  description: string | null;
  uploadedBy: UserSummary | null;
  subjects: { id: number; name: string }[];
  chapters: { id: number; subjectId: number; chapterNumber: number; title: string }[];
  questionPaperPages: TestPaperPage[];
  solutionKeyPages: TestPaperPage[];
  createdAt: string;
  updatedAt: string;
}

export type Visibility = "PRIVATE" | "SHARED";

export interface Drawing {
  id: number;
  title: string;
  width: number | null;
  height: number | null;
  visibility: Visibility;
  owner: UserSummary | null;
  preview: FileInfo | null;
  canvasData: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEntry {
  id: number;
  userId: number | null;
  username: string | null;
  action: string;
  entityType: string | null;
  entityId: number | null;
  details: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

/** Messages board — contract for an endpoint the backend does not ship yet:
 *  GET /messages?page&size -> Paged<Message>, POST /messages {content}, DELETE /messages/{id}. */
export interface Message {
  id: number;
  content: string;
  author: UserSummary | null;
  createdAt: string;
}
