package com.ptms.feedback;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.recognition.RecognitionService;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final StudentFeedbackRepository feedbackRepository;
    private final StudentRepository studentRepository;
    private final TrainingSessionRepository sessionRepository;
    private final RecognitionService recognitionService;

    @Transactional
    public FeedbackDto.Response submitFeedback(FeedbackDto.SubmitRequest request, UUID studentUserId) {
        TrainingSession session = sessionRepository.findById(request.sessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + request.sessionId()));

        Student student = null;
        if (studentUserId != null) {
            student = studentRepository.findByUserId(studentUserId).orElse(null);
        }
        if (student != null && feedbackRepository.findBySessionIdAndStudentId(session.getId(), student.getId()).isPresent()) {
            throw new BusinessException("You already sent feedback for this session");
        }
        if (Boolean.TRUE.equals(request.isAnonymous())) {
            student = null;
        }

        StudentFeedback feedback = StudentFeedback.builder()
                .session(session)
                .student(student)
                .rating(request.rating())
                .trainerRating(request.trainerRating())
                .courseRating(request.courseRating())
                .comments(request.comments())
                .isAnonymous(Boolean.TRUE.equals(request.isAnonymous()))
                .build();

        StudentFeedback saved = feedbackRepository.save(feedback);
        if (student != null) {
            recognitionService.award(student, "FEEDBACK:" + saved.getId(), "FEEDBACK", 5,
                    "Feedback for " + session.getSessionDate());
        }
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackDto.Response> getSessionFeedback(UUID sessionId, Set<UUID> allowed) {
        TrainingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + sessionId));
        if (allowed != null && (session.getBatch() == null || !allowed.contains(session.getBatch().getId()))) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        return feedbackRepository.findBySessionId(sessionId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackDto.Response> getMine(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        return feedbackRepository.findByStudentId(student.getId()).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<FeedbackDto.Response> getRecentFeedback(Set<UUID> allowed) {
        return feedbackRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(item -> allowed == null || (item.getSession() != null && item.getSession().getBatch() != null && allowed.contains(item.getSession().getBatch().getId())))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private FeedbackDto.Response mapToResponse(StudentFeedback fb) {
        String studentName = (Boolean.TRUE.equals(fb.getIsAnonymous()) || fb.getStudent() == null)
                ? "Anonymous"
                : fb.getStudent().getUser().getFullName();

        String moduleTitle = fb.getSession().getModule() != null ? fb.getSession().getModule().getTitle() : "Class";
        String trainerNames = fb.getSession().getTeacherAssignments() == null ? "" : fb.getSession().getTeacherAssignments().stream()
                .map(assignment -> assignment.getTeacher().getUser().getFullName())
                .collect(Collectors.joining(", "));
        return new FeedbackDto.Response(
                fb.getId(),
                fb.getSession().getId(),
                studentName,
                fb.getRating(),
                fb.getTrainerRating(),
                fb.getCourseRating(),
                fb.getComments(),
                fb.getIsAnonymous(),
                fb.getCreatedAt(),
                fb.getSession().getSessionDate() + " • " + moduleTitle,
                trainerNames
        );
    }
}
