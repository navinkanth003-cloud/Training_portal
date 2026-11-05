package com.ptms.timetable;

import com.ptms.batch.Batch;
import com.ptms.batch.BatchRepository;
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
import java.util.ArrayList;
import java.util.List;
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

    @Transactional(readOnly = true)
    public List<TimetableDto.SessionResponse> getSessions(UUID collegeId, UUID batchId, LocalDate fromDate, LocalDate toDate) {
        if (collegeId == null && batchId == null) {
            return sessionRepository.findAll().stream().map(this::mapToResponse).collect(Collectors.toList());
        }
        return sessionRepository.findSessions(collegeId, batchId, fromDate, toDate).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TimetableDto.SessionResponse getSessionById(UUID id) {
        TrainingSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + id));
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

        return mapToResponse(savedSession);
    }

    @Transactional
    public TimetableDto.SessionResponse updateSession(UUID id, TimetableDto.UpdateSessionRequest request) {
        TrainingSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + id));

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

        return mapToResponse(sessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public List<TimetableDto.SessionResponse> getTeacherUpcomingSessions(UUID teacherId) {
        return sessionRepository.findByTeacherIdUpcoming(teacherId, LocalDate.now()).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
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
