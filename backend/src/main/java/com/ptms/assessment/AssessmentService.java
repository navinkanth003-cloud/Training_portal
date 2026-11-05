package com.ptms.assessment;

import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AssessmentService {

    private final AssessmentTemplateRepository templateRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final StudentEvaluationRepository evaluationRepository;
    private final ProgrammeRepository programmeRepository;
    private final StudentRepository studentRepository;
    private final TrainingSessionRepository sessionRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Page<AssessmentDto.TemplateResponse> getTemplates(Pageable pageable) {
        return templateRepository.findAll(pageable).map(this::mapTemplateToResponse);
    }

    @Transactional(readOnly = true)
    public AssessmentDto.TemplateResponse getTemplateById(UUID id) {
        AssessmentTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + id));
        return mapTemplateToResponse(template);
    }

    @Transactional
    public AssessmentDto.TemplateResponse createTemplate(AssessmentDto.CreateTemplateRequest request, UUID userId) {
        Programme programme = null;
        if (request.programmeId() != null) {
            programme = programmeRepository.findById(request.programmeId()).orElse(null);
        }

        User user = userId != null ? userRepository.findById(userId).orElse(null) : null;

        AssessmentTemplate template = AssessmentTemplate.builder()
                .programme(programme)
                .title(request.title())
                .assessmentType(request.assessmentType().toUpperCase())
                .maxMarks(request.maxMarks() != null ? request.maxMarks() : BigDecimal.valueOf(100))
                .timeLimitMinutes(request.timeLimitMinutes())
                .status("PUBLISHED")
                .createdByUser(user)
                .build();

        return mapTemplateToResponse(templateRepository.save(template));
    }

    @Transactional
    public AssessmentDto.AttemptResponse submitAttempt(AssessmentDto.SubmitAttemptRequest request, UUID studentUserId) {
        AssessmentTemplate template = templateRepository.findById(request.templateId())
                .orElseThrow(() -> new ResourceNotFoundException("Template not found with id: " + request.templateId()));

        Student student = studentRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found for user id: " + studentUserId));

        TrainingSession session = null;
        if (request.sessionId() != null) {
            session = sessionRepository.findById(request.sessionId()).orElse(null);
        }

        AssessmentAttempt attempt = AssessmentAttempt.builder()
                .template(template)
                .student(student)
                .session(session)
                .startedAt(LocalDateTime.now())
                .completedAt(LocalDateTime.now())
                .status("SUBMITTED")
                .build();

        AssessmentAttempt saved = attemptRepository.save(attempt);

        return new AssessmentDto.AttemptResponse(
                saved.getId(),
                template.getId(),
                template.getTitle(),
                student.getId(),
                student.getUser().getFullName(),
                saved.getTotalScore(),
                saved.getStatus(),
                saved.getStartedAt(),
                saved.getCompletedAt()
        );
    }

    @Transactional
    public void evaluateStudent(AssessmentDto.EvaluateStudentRequest request, UUID evaluatorUserId) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));

        TrainingSession session = null;
        if (request.sessionId() != null) {
            session = sessionRepository.findById(request.sessionId()).orElse(null);
        }

        User evaluator = evaluatorUserId != null ? userRepository.findById(evaluatorUserId).orElse(null) : null;

        StudentEvaluation evaluation = StudentEvaluation.builder()
                .student(student)
                .session(session)
                .score(request.score())
                .maxScore(request.maxScore() != null ? request.maxScore() : BigDecimal.valueOf(10))
                .comments(request.comments())
                .evaluator(evaluator)
                .build();

        evaluationRepository.save(evaluation);
    }

    public AssessmentDto.TemplateResponse mapTemplateToResponse(AssessmentTemplate t) {
        List<AssessmentDto.CriteriaResponse> criteria = t.getCriteria() != null
                ? t.getCriteria().stream().map(c -> new AssessmentDto.CriteriaResponse(c.getId(), c.getCriterionName(), c.getMaxMarks(), c.getDescription(), c.getSortOrder())).collect(Collectors.toList())
                : List.of();

        List<AssessmentDto.QuestionResponse> questions = t.getQuestions() != null
                ? t.getQuestions().stream().map(q -> new AssessmentDto.QuestionResponse(q.getId(), q.getQuestionText(), q.getQuestionType(), q.getOptions(), q.getMarks(), q.getSortOrder())).collect(Collectors.toList())
                : List.of();

        return new AssessmentDto.TemplateResponse(
                t.getId(),
                t.getProgramme() != null ? t.getProgramme().getId() : null,
                t.getTitle(),
                t.getAssessmentType(),
                t.getMaxMarks(),
                t.getTimeLimitMinutes(),
                t.getStatus(),
                criteria,
                questions,
                t.getCreatedAt()
        );
    }
}
