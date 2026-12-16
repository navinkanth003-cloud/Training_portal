/**
 * PTMS (Placement Training Management System) - Application Constants
 */

export const APP_NAME = 'PTMS - Placement Training Management System';
export const APP_VERSION = '1.0.0';

// Storage Keys
export const STORAGE_KEYS = {
  TOKEN: 'ptms_token',
  REFRESH_TOKEN: 'ptms_refresh_token',
  USER: 'ptms_user',
  THEME: 'ptms_theme',
} as const;

// Roles
export const ROLES = {
  VENDOR_ADMIN: 'VENDOR_ADMIN',
  COLLEGE_ADMIN: 'COLLEGE_ADMIN',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
} as const;

export type UserRoleType = (typeof ROLES)[keyof typeof ROLES];

export function roleLabel(role?: string | null): string {
  if (role === ROLES.VENDOR_ADMIN || role === ROLES.COLLEGE_ADMIN) return 'General Admin';
  if (role === ROLES.TEACHER) return 'Trainer';
  if (role === ROLES.STUDENT) return 'Student';
  return role?.replace(/_/g, ' ') || 'User';
}

// Batch Statuses
export const BATCH_STATUS = {
  DRAFT: 'DRAFT',
  SCHEDULED: 'SCHEDULED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

// Session Statuses
export const SESSION_STATUS = {
  SCHEDULED: 'SCHEDULED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  RESCHEDULED: 'RESCHEDULED',
} as const;

// Attendance Statuses
export const ATTENDANCE_STATUS = {
  PRESENT: 'PRESENT',
  ABSENT: 'ABSENT',
  LATE: 'LATE',
  EXCUSED: 'EXCUSED',
} as const;

// Assignment Statuses
export const ASSIGNMENT_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  CLOSED: 'CLOSED',
} as const;

// Submission Statuses
export const SUBMISSION_STATUS = {
  NOT_SUBMITTED: 'NOT_SUBMITTED',
  SUBMITTED: 'SUBMITTED',
  LATE_SUBMITTED: 'LATE_SUBMITTED',
  GRADED: 'GRADED',
  RETURNED: 'RETURNED',
} as const;

// Assessment Statuses
export const ASSESSMENT_STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  EVALUATED: 'EVALUATED',
} as const;

// Attempt Statuses
export const ATTEMPT_STATUS = {
  NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
  EVALUATED: 'EVALUATED',
} as const;

// Feedback Types
export const FEEDBACK_TYPE = {
  SESSION: 'SESSION',
  TEACHER: 'TEACHER',
  PROGRAMME: 'PROGRAMME',
  INFRASTRUCTURE: 'INFRASTRUCTURE',
  GENERAL: 'GENERAL',
} as const;

// Notification Types
export const NOTIFICATION_TYPE = {
  INFO: 'INFO',
  WARNING: 'WARNING',
  SUCCESS: 'SUCCESS',
  ERROR: 'ERROR',
  REMINDER: 'REMINDER',
} as const;

// API Route Endpoints
export const API_ROUTES = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  STUDENTS: {
    BASE: '/students',
    BY_ID: (id: string) => `/students/${id}`,
    IMPORT: '/students/import',
    EXPORT: '/students/export',
    BULK_ACTION: '/students/bulk',
    ASSIGN_BATCH: (id: string) => `/students/${id}/batch`,
    ATTENDANCE: (id: string) => `/students/${id}/attendance`,
    EVALUATIONS: (id: string) => `/students/${id}/evaluations`,
    PERFORMANCE: (id: string) => `/students/${id}/performance`,
  },
  TEACHERS: {
    BASE: '/teachers',
    BY_ID: (id: string) => `/teachers/${id}`,
    IMPORT: '/teachers/import',
    EXPORT: '/teachers/export',
    SCHEDULE: (id: string) => `/teachers/${id}/schedule`,
    AVAILABILITY: (id: string) => `/teachers/${id}/availability`,
    WORKLOAD: (id: string) => `/teachers/${id}/workload`,
  },
  COLLEGES: {
    BASE: '/colleges',
    BY_ID: (id: string) => `/colleges/${id}`,
    STATS: (id: string) => `/colleges/${id}/stats`,
    CLASSROOMS: (id: string) => `/colleges/${id}/classrooms`,
    IMPORT: '/colleges/import',
    EXPORT: '/colleges/export',
  },
  PROGRAMMES: {
    BASE: '/programmes',
    BY_ID: (id: string) => `/programmes/${id}`,
    CURRICULUM: (id: string) => `/programmes/${id}/curriculum`,
    MODULES: (id: string) => `/programmes/${id}/modules`,
  },
  CURRICULUM: {
    BASE: '/curriculum',
    BY_ID: (id: string) => `/curriculum/${id}`,
    VERSIONS: (programmeId: string) => `/curriculum/programme/${programmeId}`,
    MODULES: (id: string) => `/curriculum/${id}/modules`,
    MODULE_BY_ID: (id: string, moduleId: string) => `/curriculum/${id}/modules/${moduleId}`,
    TOPICS: (id: string, moduleId: string) => `/curriculum/${id}/modules/${moduleId}/topics`,
    MATERIALS: (id: string, moduleId: string) => `/curriculum/${id}/modules/${moduleId}/materials`,
  },
  BATCHES: {
    BASE: '/batches',
    BY_ID: (id: string) => `/batches/${id}`,
    STATUS: (id: string) => `/batches/${id}/status`,
    ENROLMENTS: (id: string) => `/batches/${id}/enrolments`,
    ENROL_STUDENT: (id: string) => `/batches/${id}/enrol`,
    REMOVE_STUDENT: (id: string, studentId: string) => `/batches/${id}/students/${studentId}`,
    TRANSFERS: (id: string) => `/batches/${id}/transfers`,
    SESSIONS: (id: string) => `/batches/${id}/sessions`,
    STUDENTS: (id: string) => `/batches/${id}/students`,
    TIMETABLE: (id: string) => `/batches/${id}/timetable`,
  },
  TIMETABLE: {
    BASE: '/timetable',
    SESSIONS: '/timetable/sessions',
    SESSION_BY_ID: (id: string) => `/timetable/sessions/${id}`,
    CREATE_SESSION: '/timetable/sessions',
    UPDATE_SESSION: (id: string) => `/timetable/sessions/${id}`,
    DELETE_SESSION: (id: string) => `/timetable/sessions/${id}`,
    RESCHEDULE: (id: string) => `/timetable/sessions/${id}/reschedule`,
    CANCEL: (id: string) => `/timetable/sessions/${id}/cancel`,
    COMPLETE: (id: string) => `/timetable/sessions/${id}/complete`,
    CHANGE_REQUESTS: '/timetable/change-requests',
    CHANGE_REQUEST_BY_ID: (id: string) => `/timetable/change-requests/${id}`,
    REVIEW_CHANGE_REQUEST: (id: string) => `/timetable/change-requests/${id}/review`,
    TEACHER_CALENDAR: (teacherId: string) => `/timetable/teacher/${teacherId}`,
    BATCH_CALENDAR: (batchId: string) => `/timetable/batch/${batchId}`,
  },
  ATTENDANCE: {
    BASE: '/attendance',
    SESSION: (sessionId: string) => `/attendance/session/${sessionId}`,
    MARK: '/attendance/mark',
    BULK_MARK: '/attendance/bulk-mark',
    BATCH: (batchId: string) => `/attendance/batch/${batchId}`,
    STUDENT: (studentId: string) => `/attendance/student/${studentId}`,
    CORRECTIONS: '/attendance/corrections',
    CORRECTION_BY_ID: (id: string) => `/attendance/corrections/${id}`,
    SUBMIT_CORRECTION: '/attendance/corrections',
    REVIEW_CORRECTION: (id: string) => `/attendance/corrections/${id}/review`,
    EXPORT: '/attendance/export',
    REPORT: '/attendance/report',
  },
  ASSIGNMENTS: {
    BASE: '/assignments',
    BY_ID: (id: string) => `/assignments/${id}`,
    BATCH: (batchId: string) => `/assignments/batch/${batchId}`,
    SUBMISSIONS: (id: string) => `/assignments/${id}/submissions`,
    SUBMISSION_BY_ID: (assignmentId: string, submissionId: string) =>
      `/assignments/${assignmentId}/submissions/${submissionId}`,
    SUBMIT: (id: string) => `/assignments/${id}/submit`,
    GRADE: (submissionId: string) => `/assignments/submissions/${submissionId}/grade`,
    STUDENT_SUBMISSIONS: (studentId: string) => `/assignments/student/${studentId}`,
  },
  ASSESSMENTS: {
    BASE: '/assessments',
    BY_ID: (id: string) => `/assessments/${id}`,
    BATCH: (batchId: string) => `/assessments/batch/${batchId}`,
    QUESTIONS: (id: string) => `/assessments/${id}/questions`,
    ATTEMPTS: (id: string) => `/assessments/${id}/attempts`,
    ATTEMPT_BY_ID: (assessmentId: string, attemptId: string) =>
      `/assessments/${assessmentId}/attempts/${attemptId}`,
    START_ATTEMPT: (id: string) => `/assessments/${id}/start`,
    SUBMIT_ATTEMPT: (attemptId: string) => `/assessments/attempts/${attemptId}/submit`,
    EVALUATE_ATTEMPT: (attemptId: string) => `/assessments/attempts/${attemptId}/evaluate`,
    STUDENT_ATTEMPTS: (studentId: string) => `/assessments/student/${studentId}`,
  },
  FEEDBACK: {
    BASE: '/feedback',
    BY_ID: (id: string) => `/feedback/${id}`,
    SUBMIT: '/feedback/submit',
    SUMMARY: '/feedback/summary',
    BY_TARGET: (targetId: string) => `/feedback/target/${targetId}`,
    BY_BATCH: (batchId: string) => `/feedback/batch/${batchId}`,
    QUESTIONS: '/feedback/questions',
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    MARK_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/mark-all-read',
    UNREAD_COUNT: '/notifications/unread-count',
    PREFERENCES: '/notifications/preferences',
    DELETE: (id: string) => `/notifications/${id}`,
  },
  REPORTS: {
    DASHBOARD: '/reports/dashboard',
    ATTENDANCE: '/reports/attendance',
    PERFORMANCE: '/reports/performance',
    BATCH_SUMMARY: '/reports/batch-summary',
    PLACEMENT_READINESS: '/reports/placement-readiness',
    TEACHER_UTILIZATION: '/reports/teacher-utilization',
    COLLEGE_ANALYTICS: '/reports/college-analytics',
    EXPORT: '/reports/export',
  },
  USERS: {
    BASE: '/users',
    BY_ID: (id: string) => `/users/${id}`,
    PROFILE: '/users/profile',
    AVATAR: '/users/avatar',
    STATUS: (id: string) => `/users/${id}/status`,
    CHANGE_ROLE: (id: string) => `/users/${id}/role`,
  },
  AUDIT: {
    BASE: '/audit-logs',
    BY_ID: (id: string) => `/audit-logs/${id}`,
    BY_ENTITY: (entityType: string, entityId: string) => `/audit-logs/${entityType}/${entityId}`,
    EXPORT: '/audit-logs/export',
  },
} as const;

// Pagination Defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  PAGE_SIZE_OPTIONS: [10, 20, 50, 100],
} as const;

// Date & Time Formats (date-fns compatible)
export const DATE_FORMATS = {
  DISPLAY_DATE: 'dd MMM yyyy',
  DISPLAY_DATETIME: 'dd MMM yyyy, hh:mm a',
  DISPLAY_TIME: 'hh:mm a',
  INPUT_DATE: 'yyyy-MM-dd',
  INPUT_TIME: 'HH:mm',
  API_DATE: 'yyyy-MM-dd',
} as const;
