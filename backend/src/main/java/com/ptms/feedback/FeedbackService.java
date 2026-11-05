package com.ptms.feedback;

import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final StudentFeedbackRepository feedbackRepository;
    private final StudentRepository studentRepository;
    private final TrainingSessionRepository sessionRepository;

    @Transactional
    public FeedbackDto.Response submitFeedback(FeedbackDto.SubmitRequest request, UUID studentUserId) {
        TrainingSession session = sessionRepository.findById(request.sessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + request.sessionId()));

        Student student = null;
        if (!Boolean.TRUE.equals(request.isAnonymous()) && studentUserId != null) {
            student = studentRepository.findByUserId(studentUserId).orElse(null);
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
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackDto.Response> getSessionFeedback(UUID sessionId) {
        return feedbackRepository.findBySessionId(sessionId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private FeedbackDto.Response mapToResponse(StudentFeedback fb) {
        String studentName = (Boolean.TRUE.equals(fb.getIsAnonymous()) || fb.getStudent() == null)
                ? "Anonymous"
                : fb.getStudent().getUser().getFullName();

        return new FeedbackDto.Response(
                fb.getId(),
                fb.getSession().getId(),
                studentName,
                fb.getRating(),
                fb.getTrainerRating(),
                fb.getCourseRating(),
                fb.getComments(),
                fb.getIsAnonymous(),
                fb.getCreatedAt()
        );
    }
}
