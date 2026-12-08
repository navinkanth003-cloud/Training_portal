package com.ptms.timetable;

import com.ptms.batch.Batch;
import com.ptms.student.StudentRepository;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.batch.BatchRepository;
import com.ptms.notification.NotificationService;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.curriculum.CurriculumModule;
import com.ptms.curriculum.CurriculumModuleRepository;
import com.ptms.teacher.Teacher;
import com.ptms.teacher.TeacherRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TimetableService {

    private final TrainingSessionRepository sessionRepository;
    private final SessionTeacherAssignmentRepository teacherAssignmentRepository;
    private final BatchRepository batchRepository;
    private final CurriculumModuleRepository moduleRepository;
    private final ClassroomRepository classroomRepository;
    private final TeacherRepository teacherRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final StudentRepository studentRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<TimetableDto.SessionResponse> getSessions(UUID collegeId, UUID batchId, LocalDate fromDate, LocalDate toDate, Set<UUID> allowed) {
        List<TrainingSession> sessions = collegeId == null
                ? sessionRepository.findAll()
                : sessionRepository.findSessions(collegeId, batchId, fromDate, toDate);
        return sessions.stream()
                .filter(session -> batchId == null || (session.getBatch() != null && batchId.equals(session.getBatch().getId())))
                .filter(session -> allowed == null || (session.getBatch() != null && allowed.contains(session.getBatch().getId())))
                .filter(session -> fromDate == null || !session.getSessionDate().isBefore(fromDate))
                .filter(session -> toDate == null || !session.getSessionDate().isAfter(toDate))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TimetableDto.SessionResponse getSessionById(UUID id, Set<UUID> allowed) {
        TrainingSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + id));
        if (allowed != null && (session.getBatch() == null || !allowed.contains(session.getBatch().getId()))) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        return mapToResponse(session);
    }

    @Transactional(readOnly = true)
    public TimetableDto.ConflictReport validateConflicts(TimetableDto.ConflictValidationRequest request) {
        List<String> errors = new ArrayList<>();

        if (request.endTime().isBefore(request.startTime()) || request.endTime().equals(request.startTime())) {
            errors.add("End time must be after start time");
        }

        // 1. Batch conflict
        List<TrainingSession> batchOverlaps = sessionRepository.findBatchOverlaps(
                request.batchId(), request.sessionDate(), request.startTime(), request.endTime(), request.sessionId()
        );
        if (!batchOverlaps.isEmpty()) {
            errors.add("Batch already has a scheduled session during this time slot (" +
                    batchOverlaps.get(0).getStartTime() + " - " + batchOverlaps.get(0).getEndTime() + ")");
        }

        // 2. Classroom conflict
        if (request.classroomId() != null) {
            List<TrainingSession> roomOverlaps = sessionRepository.findClassroomOverlaps(
                    request.classroomId(), request.sessionDate(), request.startTime(), request.endTime(), request.sessionId()
            );
            if (!roomOverlaps.isEmpty()) {
                errors.add("Classroom is already booked by another session (" +
                        roomOverlaps.get(0).getStartTime() + " - " + roomOverlaps.get(0).getEndTime() + ")");
            }
        }

        // 3. Teacher conflicts
        if (request.teacherIds() != null) {
            for (UUID teacherId : request.teacherIds()) {
                List<TrainingSession> teacherOverlaps = sessionRepository.findTeacherOverlaps(
                        teacherId, request.sessionDate(), request.startTime(), request.endTime(), request.sessionId()
                );
                if (!teacherOverlaps.isEmpty()) {
                    Teacher t = teacherRepository.findById(teacherId).orElse(null);
                    String name = t != null ? t.getUser().getFullName() : teacherId.toString();
                    errors.add("Teacher " + name + " is already assigned to another session during this time");
                }
            }
        }

        return new TimetableDto.ConflictReport(!errors.isEmpty(), errors);
    }

    @Transactional
    public TimetableDto.SessionResponse createSession(TimetableDto.CreateSessionRequest request) {
        TimetableDto.ConflictReport conflictReport = validateConflicts(new TimetableDto.ConflictValidationRequest(
                null, request.batchId(), request.classroomId(), request.sessionDate(),
                request.startTime(), request.endTime(), request.teacherIds()
        ));

        if (conflictReport.hasConflicts()) {
            throw new BusinessException("Cannot schedule session due to conflicts: " + String.join(", ", conflictReport.errors()));
        }

        Batch batch = batchRepository.findById(request.batchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.batchId()));

        CurriculumModule module = null;
        if (request.moduleId() != null) {
            module = moduleRepository.findById(request.moduleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + request.moduleId()));
        }

        Classroom classroom = null;
        if (request.classroomId() != null) {
            classroom = classroomRepository.findById(request.classroomId())
                    .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + request.classroomId()));
        }

        TrainingSession session = TrainingSession.builder()
                .batch(batch)
                .module(module)
                .classroom(classroom)
                .sessionDate(request.sessionDate())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status("SCHEDULED")
                .notes(request.notes())
                .build();

        TrainingSession savedSession = sessionRepository.save(session);

        if (request.teacherIds() != null) {
            for (UUID teacherId : request.teacherIds()) {
                Teacher teacher = teacherRepository.findById(teacherId)
                        .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + teacherId));

                SessionTeacherAssignment sta = SessionTeacherAssignment.builder()
                        .session(savedSession)
                        .teacher(teacher)
                        .assignmentType("PRIMARY")
                        .build();

                teacherAssignmentRepository.save(sta);
                savedSession.getTeacherAssignments().add(sta);
            }
        }

        notifyBatch(batch, "Session scheduled",
                (module != null ? module.getTitle() : "A class") + " is on " + savedSession.getSessionDate() + ".");
        return mapToResponse(savedSession);
    }

    @Transactional
    public TimetableDto.SessionResponse updateSession(UUID id, TimetableDto.UpdateSessionRequest request, Set<UUID> allowed) {
        TrainingSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + id));
        if (allowed != null && (session.getBatch() == null || !allowed.contains(session.getBatch().getId()))) {
            throw new BusinessException("That record is outside the batches you can access");
        }

        if (request.sessionDate() != null) session.setSessionDate(request.sessionDate());
        if (request.startTime() != null) session.setStartTime(request.startTime());
        if (request.endTime() != null) session.setEndTime(request.endTime());
        if (request.status() != null) session.setStatus(request.status());
        if (request.notes() != null) session.setNotes(request.notes());

        if (request.moduleId() != null) {
            CurriculumModule module = moduleRepository.findById(request.moduleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + request.moduleId()));
            session.setModule(module);
        }

        if (request.classroomId() != null) {
            Classroom classroom = classroomRepository.findById(request.classroomId())
                    .orElseThrow(() -> new ResourceNotFoundException("Classroom not found with id: " + request.classroomId()));
            session.setClassroom(classroom);
        }

        if (request.teacherIds() != null) {
            teacherAssignmentRepository.deleteAll(new ArrayList<>(session.getTeacherAssignments()));
            session.getTeacherAssignments().clear();
            for (UUID teacherId : request.teacherIds()) {
                Teacher teacher = teacherRepository.findById(teacherId)
                        .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + teacherId));
                SessionTeacherAssignment assignment = SessionTeacherAssignment.builder()
                        .session(session)
                        .teacher(teacher)
                        .assignmentType("PRIMARY")
                        .build();
                session.getTeacherAssignments().add(teacherAssignmentRepository.save(assignment));
            }
        }

        TrainingSession saved = sessionRepository.save(session);
        if (request.status() != null || request.sessionDate() != null || request.startTime() != null || request.teacherIds() != null) {
            notifyBatch(saved.getBatch(), "Timetable updated",
                    saved.getBatch().getBatchName() + " on " + saved.getSessionDate() + " is now " + saved.getStatus() + ".");
        }
        return mapToResponse(saved);
    }

    private void notifyBatch(Batch batch, String title, String message) {
        enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment ->
                notificationService.createNotification(
                        enrolment.getStudent().getUser().getId(),
                        title,
                        message,
                        "TIMETABLE",
                        "BATCH",
                        batch.getId()
                ));
    }

    @Transactional(readOnly = true)
    public List<TimetableDto.SessionResponse> getTeacherUpcomingSessions(UUID teacherId) {
        return sessionRepository.findByTeacherIdUpcoming(teacherId, LocalDate.now()).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public String calendar(UUID userId, boolean student, boolean teacher) {
        List<TrainingSession> sessions;
        if (student) {
            var profile = studentRepository.findByUserId(userId).orElse(null);
            var enrolment = profile == null ? java.util.Optional.<com.ptms.batch.BatchEnrolment>empty() : enrolmentRepository.findByStudentIdAndStatus(profile.getId(), "ACTIVE");
            sessions = enrolment.map(item -> sessionRepository.findByBatchId(item.getBatch().getId())).orElse(List.of());
        } else if (teacher) {
            var trainer = teacherRepository.findByUserId(userId).orElse(null);
            sessions = trainer == null ? List.of() : sessionRepository.findByTeacherId(trainer.getId());
        } else {
            sessions = sessionRepository.findAll();
        }
        DateTimeFormatter time = DateTimeFormatter.ofPattern("HHmmss");
        StringBuilder ics = new StringBuilder("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//PTMS//Training//EN\r\n");
        for (TrainingSession session : sessions) {
            if ("CANCELLED".equals(session.getStatus())) continue;
            String start = session.getSessionDate().format(DateTimeFormatter.BASIC_ISO_DATE) + "T" + session.getStartTime().format(time);
            String end = session.getSessionDate().format(DateTimeFormatter.BASIC_ISO_DATE) + "T" + session.getEndTime().format(time);
            String summary = (session.getModule() != null ? session.getModule().getTitle() : "Training") + " " + session.getBatch().getBatchName();
            String location = session.getClassroom() != null ? session.getClassroom().getRoomName() : "";
            ics.append("BEGIN:VEVENT\r\n")
                    .append("UID:").append(session.getId()).append("@ptms\r\n")
                    .append("DTSTART:").append(start).append("\r\n")
                    .append("DTEND:").append(end).append("\r\n")
                    .append("SUMMARY:").append(summary.replace("\n", " ")).append("\r\n")
                    .append("LOCATION:").append(location).append("\r\n")
                    .append("END:VEVENT\r\n");
        }
        ics.append("END:VCALENDAR\r\n");
        return ics.toString();
    }

    public TimetableDto.SessionResponse mapToResponse(TrainingSession session) {
        List<TimetableDto.TeacherAssignmentResponse> teachers = session.getTeacherAssignments() != null
                ? session.getTeacherAssignments().stream()
                    .map(ta -> new TimetableDto.TeacherAssignmentResponse(
                            ta.getId(), ta.getTeacher().getId(),
                            ta.getTeacher().getUser().getFullName(), ta.getAssignmentType()
                    ))
                    .collect(Collectors.toList())
                : List.of();

        return new TimetableDto.SessionResponse(
                session.getId(),
                session.getBatch().getId(),
                session.getBatch().getBatchName(),
                session.getModule() != null ? session.getModule().getId() : null,
                session.getModule() != null ? session.getModule().getTitle() : null,
                session.getModule() != null ? session.getModule().getDayNumber() : null,
                session.getClassroom() != null ? session.getClassroom().getId() : null,
                session.getClassroom() != null ? session.getClassroom().getRoomName() : null,
                session.getSessionDate(),
                session.getStartTime(),
                session.getEndTime(),
                session.getStatus(),
                session.getNotes(),
                teachers,
                session.getCreatedAt()
        );
    }
}
