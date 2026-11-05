// Roles
export type UserRole = 'VENDOR_ADMIN' | 'COLLEGE_ADMIN' | 'TEACHER' | 'STUDENT';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  collegeId?: string;
  collegeName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Student {
  id: string;
  userId: string;
  user?: User;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  avatar?: string;
  collegeId: string;
  collegeName?: string;
  department: string;
  year: number;
  section?: string;
  rollNumber: string;
  registrationNumber: string;
  batchId?: string;
  batchName?: string;
  attendancePercentage?: number;
  assignmentsCompleted?: number;
  assessmentAverage?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Teacher {
  id: string;
  userId: string;
  user?: User;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  avatar?: string;
  specialization?: string;
  qualification?: string;
  experience?: number;
  collegeId?: string;
  collegeName?: string;
  activeBatches?: number;
  totalSessions?: number;
  upcomingSessions?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface College {
  id: string;
  name: string;
  code: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  website?: string;
  principalName?: string;
  contactPerson?: string;
  contactPhone?: string;
  contactEmail?: string;
  totalStudents?: number;
  activeBatches?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  logo?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Programme {
  id: string;
  name: string;
  code: string;
  description?: string;
  durationHours: number;
  totalModules?: number;
  totalTopics?: number;
  category?: string;
  level?: string;
  prerequisites?: string;
  objectives?: string[];
  isActive: boolean;
  activeBatches?: number;
  totalBatches?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CurriculumVersion {
  id: string;
  programmeId: string;
  programmeName?: string;
  version: string;
  description?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  modules: CurriculumModule[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CurriculumModule {
  id: string;
  curriculumVersionId: string;
  name: string;
  code: string;
  description?: string;
  sequenceOrder: number;
  durationHours: number;
  topics: ModuleTopic[];
  activities: ModuleActivity[];
  materials: LearningMaterial[];
  createdAt: string;
  updatedAt: string;
}

export interface ModuleTopic {
  id: string;
  moduleId: string;
  name: string;
  description?: string;
  sequenceOrder: number;
  durationMinutes: number;
  learningObjectives?: string[];
}

export interface ModuleActivity {
  id: string;
  moduleId: string;
  name: string;
  type: 'LAB' | 'EXERCISE' | 'PROJECT' | 'QUIZ' | 'DISCUSSION' | 'OTHER';
  description?: string;
  durationMinutes: number;
  instructions?: string;
  sequenceOrder: number;
}

export interface LearningMaterial {
  id: string;
  moduleId: string;
  title: string;
  type: 'DOCUMENT' | 'VIDEO' | 'LINK' | 'PRESENTATION' | 'CODE' | 'OTHER';
  url?: string;
  fileUrl?: string;
  description?: string;
  sequenceOrder: number;
}

// Batch types
export type BatchStatus = 'DRAFT' | 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Batch {
  id: string;
  name: string;
  code: string;
  programmeId: string;
  programmeName?: string;
  collegeId: string;
  collegeName?: string;
  curriculumVersionId?: string;
  status: BatchStatus;
  startDate: string;
  endDate?: string;
  capacity: number;
  enrolledCount: number;
  classroomId?: string;
  classroomName?: string;
  primaryTeacherId?: string;
  primaryTeacherName?: string;
  schedule?: string;
  description?: string;
  progress?: number;
  completedSessions?: number;
  totalSessions?: number;
  averageAttendance?: number;
  createdAt: string;
  updatedAt: string;
}

export interface BatchEnrolment {
  id: string;
  batchId: string;
  studentId: string;
  student?: Student;
  enrolledAt: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'TRANSFERRED';
  completedAt?: string;
}

export interface BatchTransfer {
  id: string;
  studentId: string;
  studentName?: string;
  fromBatchId: string;
  fromBatchName?: string;
  toBatchId: string;
  toBatchName?: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  approvedBy?: string;
  requestedAt: string;
  processedAt?: string;
}

export interface Classroom {
  id: string;
  name: string;
  code: string;
  collegeId: string;
  collegeName?: string;
  building?: string;
  floor?: string;
  capacity: number;
  facilities?: string[];
  isActive: boolean;
}

// Teacher availability
export interface TeacherAvailability {
  id: string;
  teacherId: string;
  dayOfWeek: number; // 0-6
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isRecurring: boolean;
  specificDate?: string;
  notes?: string;
}

// Session types
export type SessionStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';

export interface TrainingSession {
  id: string;
  batchId: string;
  batchName?: string;
  moduleId?: string;
  moduleName?: string;
  topicId?: string;
  topicName?: string;
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  classroomId?: string;
  classroomName?: string;
  teachers: SessionTeacher[];
  attendanceMarked: boolean;
  presentCount?: number;
  absentCount?: number;
  totalStudents?: number;
  notes?: string;
  completionNotes?: string;
  topicsCovered?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SessionTeacher {
  id: string;
  sessionId: string;
  teacherId: string;
  teacherName: string;
  role: 'PRIMARY' | 'ASSISTANT' | 'GUEST';
}

export interface SessionCompletion {
  sessionId: string;
  status: SessionStatus;
  completionNotes?: string;
  topicsCovered: string[];
  materialsUsed?: string[];
}

// Attendance types
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  studentName?: string;
  rollNumber?: string;
  status: AttendanceStatus;
  markedBy: string;
  markedAt: string;
  remarks?: string;
}

export interface AttendanceCorrection {
  id: string;
  attendanceId: string;
  sessionId: string;
  sessionTitle?: string;
  sessionDate?: string;
  studentId: string;
  studentName?: string;
  originalStatus: AttendanceStatus;
  requestedStatus: AttendanceStatus;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedBy: string;
  requestedByName?: string;
  reviewedBy?: string;
  reviewedByName?: string;
  requestedAt: string;
  reviewedAt?: string;
  reviewRemarks?: string;
}

// Assignment types
export type AssignmentStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';
export type SubmissionStatus = 'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE_SUBMITTED' | 'GRADED' | 'RETURNED';

export interface Assignment {
  id: string;
  batchId: string;
  batchName?: string;
  moduleId?: string;
  moduleName?: string;
  title: string;
  description: string;
  instructions?: string;
  dueDate: string;
  maxScore: number;
  status: AssignmentStatus;
  attachments?: string[];
  totalSubmissions?: number;
  gradedCount?: number;
  totalStudents?: number;
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName?: string;
  rollNumber?: string;
  content?: string;
  attachments?: string[];
  submittedAt: string;
  status: SubmissionStatus;
  score?: number;
  maxScore: number;
  feedback?: string;
  gradedBy?: string;
  gradedByName?: string;
  gradedAt?: string;
}

// Assessment types
export type AssessmentType = 'MCQ' | 'SUBJECTIVE' | 'PRACTICAL' | 'MIXED';
export type AssessmentStatus = 'DRAFT' | 'PUBLISHED' | 'IN_PROGRESS' | 'COMPLETED' | 'EVALUATED';
export type AttemptStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATED';

export interface AssessmentTemplate {
  id: string;
  batchId: string;
  batchName?: string;
  moduleId?: string;
  moduleName?: string;
  title: string;
  description?: string;
  type: AssessmentType;
  totalMarks: number;
  passingMarks: number;
  durationMinutes: number;
  scheduledDate?: string;
  startTime?: string;
  endTime?: string;
  status: AssessmentStatus;
  instructions?: string;
  criteria: AssessmentCriteria[];
  questions: AssessmentQuestion[];
  totalAttempts?: number;
  evaluatedCount?: number;
  averageScore?: number;
  passPercentage?: number;
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssessmentCriteria {
  id: string;
  assessmentId: string;
  name: string;
  description?: string;
  maxMarks: number;
  weightage: number;
}

export interface AssessmentQuestion {
  id: string;
  assessmentId: string;
  questionText: string;
  questionType: 'MCQ' | 'SHORT_ANSWER' | 'LONG_ANSWER' | 'CODE' | 'FILE_UPLOAD';
  options?: string[];
  correctAnswer?: string;
  marks: number;
  sequenceOrder: number;
  explanation?: string;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  studentId: string;
  studentName?: string;
  rollNumber?: string;
  status: AttemptStatus;
  startedAt?: string;
  submittedAt?: string;
  totalScore?: number;
  maxScore: number;
  percentage?: number;
  passed?: boolean;
  answers: AssessmentAnswer[];
  evaluatedBy?: string;
  evaluatedByName?: string;
  evaluatedAt?: string;
  feedback?: string;
}

export interface AssessmentAnswer {
  id: string;
  attemptId: string;
  questionId: string;
  answer: string;
  isCorrect?: boolean;
  marksAwarded?: number;
  feedback?: string;
}

// Evaluation
export interface StudentEvaluation {
  id: string;
  studentId: string;
  studentName?: string;
  batchId: string;
  batchName?: string;
  overallScore?: number;
  attendanceScore?: number;
  assignmentScore?: number;
  assessmentScore?: number;
  participationScore?: number;
  remarks?: string;
  evaluatedBy: string;
  evaluatedByName?: string;
  evaluatedAt: string;
}

// Feedback
export type FeedbackType = 'SESSION' | 'TEACHER' | 'PROGRAMME' | 'INFRASTRUCTURE' | 'GENERAL';

export interface StudentFeedback {
  id: string;
  studentId: string;
  studentName?: string;
  type: FeedbackType;
  targetId?: string;
  targetName?: string;
  batchId?: string;
  batchName?: string;
  rating: number;
  comments?: string;
  isAnonymous: boolean;
  responses?: Record<string, number | string>;
  createdAt: string;
}

// Notifications
export type NotificationType = 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR' | 'REMINDER';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreference {
  id: string;
  userId: string;
  emailEnabled: boolean;
  pushEnabled: boolean;
  smsEnabled: boolean;
  categories: Record<string, boolean>;
}

// Audit Log
export interface AuditLog {
  id: string;
  userId: string;
  userName?: string;
  userRole?: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

// Schedule Change
export interface ScheduleChangeRequest {
  id: string;
  sessionId: string;
  sessionTitle?: string;
  requestedBy: string;
  requestedByName?: string;
  changeType: 'RESCHEDULE' | 'CANCEL' | 'ROOM_CHANGE' | 'TEACHER_CHANGE';
  reason: string;
  proposedDate?: string;
  proposedStartTime?: string;
  proposedEndTime?: string;
  proposedClassroomId?: string;
  proposedTeacherId?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  reviewRemarks?: string;
  createdAt: string;
}

// Dashboard stats
export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalBatches: number;
  activeBatches: number;
  totalColleges: number;
  totalProgrammes: number;
  sessionsToday: number;
  averageAttendance: number;
  upcomingSessions: number;
  pendingAssignments: number;
  recentActivities: RecentActivity[];
}

export interface RecentActivity {
  id: string;
  type: string;
  message: string;
  timestamp: string;
  userId?: string;
  userName?: string;
}

// Filter/Query types
export interface StudentFilters {
  search?: string;
  collegeId?: string;
  department?: string;
  year?: number;
  section?: string;
  batchId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TeacherFilters {
  search?: string;
  collegeId?: string;
  specialization?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface BatchFilters {
  search?: string;
  programmeId?: string;
  collegeId?: string;
  status?: BatchStatus;
  teacherId?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SessionFilters {
  batchId?: string;
  teacherId?: string;
  status?: SessionStatus;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface AttendanceFilters {
  sessionId?: string;
  batchId?: string;
  studentId?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: AttendanceStatus;
}

export interface ImportResult {
  totalRows: number;
  successCount: number;
  errorCount: number;
  errors: ImportError[];
}

export interface ImportError {
  row: number;
  field: string;
  message: string;
}
