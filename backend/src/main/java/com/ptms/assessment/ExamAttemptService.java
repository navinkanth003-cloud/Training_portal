package com.ptms.assessment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ptms.common.FileStorageService;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.recognition.RecognitionService;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ExamAttemptService {

    private static final ObjectMapper JSON = new ObjectMapper();

    private final AssessmentTemplateRepository templateRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AssessmentQuestionRepository questionRepository;
    private final AssessmentAnswerRepository answerRepository;
    private final AssessmentFocusEventRepository focusEventRepository;
    private final StudentRepository studentRepository;
    private final AssessmentService assessmentService;
    private final FileStorageService fileStorageService;
    private final RecognitionService recognitionService;

    @Transactional
    public AssessmentDto.ExamPaper start(UUID templateId, UUID studentUserId) {
        AssessmentTemplate template = published(templateId);
        Student student = student(studentUserId);
        assessmentService.assertStudentMayTake(template, student);
        LocalDateTime now = LocalDateTime.now();
        if (template.getAvailableFrom() != null && now.isBefore(template.getAvailableFrom())) {
            throw new BusinessException("This assessment is not open yet");
        }
        if (template.getAvailableUntil() != null && now.isAfter(template.getAvailableUntil())) {
            throw new BusinessException("This assessment is closed");
        }
        List<AssessmentAttempt> earlier = attemptRepository.findAllByTemplateIdAndStudentId(template.getId(), student.getId());
        AssessmentAttempt open = earlier.stream().filter(item -> "IN_PROGRESS".equals(item.getStatus())).findFirst().orElse(null);
        if (open != null) {
            if (expired(open)) {
                finish(open, "TIME_EXPIRED");
                throw new BusinessException("The time for this attempt has ended and it was submitted");
            }
            return paper(open, earlier.size());
        }
        long finished = earlier.stream().filter(item -> !"IN_PROGRESS".equals(item.getStatus())).count();
        int allowed = template.getMaxAttempts() == null || template.getMaxAttempts() < 1 ? 1 : template.getMaxAttempts();
        if (finished >= allowed) {
            throw new BusinessException("You have used every attempt for this assessment");
        }
        List<AssessmentQuestion> questions = new ArrayList<>(questionRepository.findByTemplateId(template.getId()));
        if (Boolean.TRUE.equals(template.getShuffleQuestions())) {
            Collections.shuffle(questions);
        }
        List<String> order = questions.stream().map(question -> question.getId().toString()).toList();
        AssessmentAttempt attempt = attemptRepository.save(AssessmentAttempt.builder()
                .template(template)
                .student(student)
                .startedAt(now)
                .status("IN_PROGRESS")
                .deadlineAt(deadline(template, now))
                .questionOrder(write(order))
                .attemptNumber((int) finished + 1)
                .focusCount(0)
                .flagged(false)
                .build());
        return paper(attempt, (int) finished + 1);
    }

    @Transactional
    public AssessmentDto.ExamPaper saveAnswer(UUID attemptId, AssessmentDto.SaveAnswerRequest request, UUID studentUserId) {
        AssessmentAttempt attempt = openAttempt(attemptId, studentUserId);
        if (expired(attempt)) {
            finish(attempt, "TIME_EXPIRED");
            throw new BusinessException("Time is up. Your saved answers were submitted");
        }
        if (request.questionId() == null) {
            throw new BusinessException("Choose a question before saving an answer");
        }
        AssessmentQuestion question = questionRepository.findById(request.questionId())
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        if (!question.getTemplate().getId().equals(attempt.getTemplate().getId())) {
            throw new BusinessException("That question does not belong to this assessment");
        }
        AssessmentAnswer answer = answerRepository.findByAttemptIdAndQuestionId(attempt.getId(), question.getId())
                .orElseGet(() -> AssessmentAnswer.builder().attempt(attempt).question(question).build());
        if (request.answerText() != null) {
            answer.setAnswerText(request.answerText());
        }
        answerRepository.save(answer);
        if (request.markedForReview() != null) {
            Set<String> marked = new LinkedHashSet<>(readList(attempt.getMarkedReview()));
            if (request.markedForReview()) marked.add(question.getId().toString());
            else marked.remove(question.getId().toString());
            attempt.setMarkedReview(write(new ArrayList<>(marked)));
            attemptRepository.save(attempt);
        }
        return paper(attempt, attempt.getAttemptNumber() == null ? 1 : attempt.getAttemptNumber());
    }

    @Transactional
    public AssessmentDto.ExamPaper saveFile(UUID attemptId, UUID questionId, MultipartFile file, UUID studentUserId) {
        AssessmentAttempt attempt = openAttempt(attemptId, studentUserId);
        if (expired(attempt)) {
            finish(attempt, "TIME_EXPIRED");
            throw new BusinessException("Time is up. Your saved answers were submitted");
        }
        AssessmentQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        if (!question.getTemplate().getId().equals(attempt.getTemplate().getId())) {
            throw new BusinessException("That question does not belong to this assessment");
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Choose a file before uploading");
        }
        FileStorageService.Stored stored = fileStorageService.save(file, "assessments");
        AssessmentAnswer answer = answerRepository.findByAttemptIdAndQuestionId(attempt.getId(), question.getId())
                .orElseGet(() -> AssessmentAnswer.builder().attempt(attempt).question(question).build());
        answer.setFileName(stored.fileName());
        answer.setStorageKey(stored.storageKey());
        if (answer.getAnswerText() == null || answer.getAnswerText().isBlank()) {
            answer.setAnswerText(stored.fileName());
        }
        answerRepository.save(answer);
        return paper(attempt, attempt.getAttemptNumber() == null ? 1 : attempt.getAttemptNumber());
    }

    @Transactional
    public AssessmentDto.AttemptResponse submit(UUID attemptId, UUID studentUserId, String reason) {
        AssessmentAttempt attempt = openAttempt(attemptId, studentUserId);
        String why = expired(attempt) ? "TIME_EXPIRED" : reason;
        return assessmentService.toAttemptResponse(finish(attempt, why), true);
    }

    @Transactional
    public AssessmentDto.FocusResult focus(UUID attemptId, String eventType, UUID studentUserId) {
        AssessmentAttempt attempt = openAttempt(attemptId, studentUserId);
        String policy = attempt.getTemplate().getFocusPolicy() == null ? "OFF" : attempt.getTemplate().getFocusPolicy();
        if (!"EXAM".equalsIgnoreCase(attempt.getTemplate().getExamMode()) || "OFF".equals(policy)) {
            return new AssessmentDto.FocusResult(attempt.getFocusCount() == null ? 0 : attempt.getFocusCount(), false, false, "Focus monitoring is off for this assessment");
        }
        if ("HIDDEN".equalsIgnoreCase(eventType)) {
            int count = (attempt.getFocusCount() == null ? 0 : attempt.getFocusCount()) + 1;
            attempt.setFocusCount(count);
            int limit = attempt.getTemplate().getFocusLimit() == null ? 3 : attempt.getTemplate().getFocusLimit();
            boolean flag = ("FLAG".equals(policy) || "AUTOSUBMIT".equals(policy)) && count >= limit;
            if (flag) attempt.setFlagged(true);
            attemptRepository.save(attempt);
            focusEventRepository.save(AssessmentFocusEvent.builder()
                    .attempt(attempt)
                    .eventType("HIDDEN")
                    .detail("Focus change detected")
                    .happenedAt(LocalDateTime.now())
                    .build());
            if ("AUTOSUBMIT".equals(policy) && count >= limit) {
                finish(attempt, "FOCUS_LIMIT");
                return new AssessmentDto.FocusResult(count, true, true, "Focus change detected. The attempt was submitted because it reached the limit your trainer set.");
            }
            String message = flag
                    ? "Focus change detected. This attempt is flagged for your trainer to review. It is not marked as cheating."
                    : "Focus change detected. Stay on this exam page. This is a warning, not an accusation.";
            return new AssessmentDto.FocusResult(count, flag, false, message);
        }
        focusEventRepository.save(AssessmentFocusEvent.builder()
                .attempt(attempt)
                .eventType("RETURNED")
                .detail("Returned to the exam")
                .happenedAt(LocalDateTime.now())
                .build());
        return new AssessmentDto.FocusResult(attempt.getFocusCount() == null ? 0 : attempt.getFocusCount(), Boolean.TRUE.equals(attempt.getFlagged()), false, "You are back on the exam.");
    }

    @Transactional(readOnly = true)
    public List<AssessmentDto.AttemptReview> monitor(UUID templateId, Set<UUID> allowed) {
        return assessmentService.getTemplateAttempts(templateId, allowed);
    }

    private AssessmentAttempt finish(AssessmentAttempt attempt, String reason) {
        if (!"IN_PROGRESS".equals(attempt.getStatus())) {
            return attempt;
        }
        List<AssessmentQuestion> questions = ordered(attempt);
        List<AssessmentAnswer> stored = answerRepository.findByAttemptId(attempt.getId());
        BigDecimal total = BigDecimal.ZERO;
        boolean needsTrainer = false;
        for (AssessmentQuestion question : questions) {
            AssessmentAnswer answer = stored.stream().filter(item -> item.getQuestion().getId().equals(question.getId())).findFirst().orElse(null);
            boolean objective = objective(question.getQuestionType());
            if (!objective) {
                needsTrainer = true;
                continue;
            }
            BigDecimal awarded = assessmentService.objectiveAward(question, answer == null ? null : answer.getAnswerText());
            total = total.add(awarded);
            if (answer == null) {
                answerRepository.save(AssessmentAnswer.builder().attempt(attempt).question(question).marksAwarded(awarded).build());
            } else {
                answer.setMarksAwarded(awarded);
                answerRepository.save(answer);
            }
        }
        boolean auto = reason != null && !reason.isBlank();
        attempt.setCompletedAt(LocalDateTime.now());
        attempt.setAutoSubmitReason(auto && !"SUBMIT".equals(reason) ? reason : null);
        attempt.setTotalScore(needsTrainer ? null : total);
        attempt.setStatus(!needsTrainer ? "EVALUATED" : (attempt.getAutoSubmitReason() != null ? "AUTO_SUBMITTED" : "SUBMITTED"));
        AssessmentAttempt saved = attemptRepository.save(attempt);
        recognitionService.award(saved.getStudent(), "ATTEMPT:" + saved.getId(), "ASSESSMENT", 8, "Submitted " + saved.getTemplate().getTitle());
        return saved;
    }

    private AssessmentDto.ExamPaper paper(AssessmentAttempt attempt, int attemptsUsed) {
        AssessmentTemplate template = attempt.getTemplate();
        Set<String> marked = new LinkedHashSet<>(readList(attempt.getMarkedReview()));
        List<AssessmentAnswer> stored = answerRepository.findByAttemptId(attempt.getId());
        List<AssessmentDto.PaperQuestion> questions = new ArrayList<>();
        for (AssessmentQuestion question : ordered(attempt)) {
            AssessmentAnswer answer = stored.stream().filter(item -> item.getQuestion().getId().equals(question.getId())).findFirst().orElse(null);
            List<String> options = optionsFor(question);
            boolean hasImage = question.getImageKey() != null && !question.getImageKey().isBlank();
            boolean hasAudio = question.getAudioKey() != null && !question.getAudioKey().isBlank();
            questions.add(new AssessmentDto.PaperQuestion(
                    question.getId(),
                    question.getQuestionText(),
                    question.getQuestionType(),
                    options,
                    question.getMarks(),
                    answer == null ? null : answer.getAnswerText(),
                    answer == null ? null : answer.getFileName(),
                    marked.contains(question.getId().toString()),
                    hasImage,
                    hasImage ? imageData(question) : null,
                    hasAudio,
                    hasAudio ? audioData(question) : null
            ));
        }
        return new AssessmentDto.ExamPaper(
                assessmentService.toAttemptResponse(attempt, true),
                template.getInstructions(),
                template.getExamMode() == null ? "PRACTICE" : template.getExamMode(),
                template.getNavigation() == null ? "FREE" : template.getNavigation(),
                template.getFocusPolicy() == null ? "OFF" : template.getFocusPolicy(),
                template.getFocusLimit(),
                template.getTimeLimitMinutes(),
                template.getMaxMarks(),
                template.getPassMarks(),
                template.getMaxAttempts() == null ? 1 : template.getMaxAttempts(),
                attemptsUsed,
                template.getCreatedByUser() != null ? template.getCreatedByUser().getFullName() : null,
                questions
        );
    }

    private String audioData(AssessmentQuestion question) {
        try {
            String name = question.getAudioName() == null ? "question.mp3" : question.getAudioName();
            byte[] bytes = java.nio.file.Files.readAllBytes(fileStorageService.resolve(question.getAudioKey()));
            return "data:" + fileStorageService.mediaType(name) + ";base64," + java.util.Base64.getEncoder().encodeToString(bytes);
        } catch (Exception ex) {
            return null;
        }
    }

    private String imageData(AssessmentQuestion question) {
        try {
            String name = question.getImageName() == null ? "question.png" : question.getImageName();
            byte[] bytes = java.nio.file.Files.readAllBytes(fileStorageService.resolve(question.getImageKey()));
            return "data:" + fileStorageService.mediaType(name) + ";base64," + java.util.Base64.getEncoder().encodeToString(bytes);
        } catch (Exception ex) {
            return null;
        }
    }

    private List<AssessmentQuestion> ordered(AssessmentAttempt attempt) {
        List<AssessmentQuestion> questions = new ArrayList<>(questionRepository.findByTemplateId(attempt.getTemplate().getId()));
        List<String> order = readList(attempt.getQuestionOrder());
        if (order.isEmpty()) {
            questions.sort(java.util.Comparator.comparing(question -> question.getSortOrder() == null ? 0 : question.getSortOrder()));
            return questions;
        }
        List<AssessmentQuestion> sorted = new ArrayList<>();
        for (String id : order) {
            questions.stream().filter(question -> question.getId().toString().equals(id)).findFirst().ifPresent(sorted::add);
        }
        for (AssessmentQuestion question : questions) {
            if (sorted.stream().noneMatch(item -> item.getId().equals(question.getId()))) sorted.add(question);
        }
        return sorted;
    }

    private List<String> optionsFor(AssessmentQuestion question) {
        if (question.getOptions() == null || question.getOptions().isBlank()) {
            if ("TRUE_FALSE".equalsIgnoreCase(question.getQuestionType())) return List.of("True", "False");
            return List.of();
        }
        List<String> options = new ArrayList<>();
        try {
            var parsed = JSON.readTree(question.getOptions());
            if (parsed.isArray()) parsed.forEach(node -> options.add(node.asText()));
        } catch (Exception ignored) {
            return List.of();
        }
        return options;
    }

    private AssessmentAttempt openAttempt(UUID attemptId, UUID studentUserId) {
        AssessmentAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found"));
        Student student = student(studentUserId);
        if (!attempt.getStudent().getId().equals(student.getId())) {
            throw new BusinessException("You can open only your own attempt");
        }
        if (!"IN_PROGRESS".equals(attempt.getStatus())) {
            throw new BusinessException("This attempt is already submitted");
        }
        return attempt;
    }

    private boolean expired(AssessmentAttempt attempt) {
        return attempt.getDeadlineAt() != null && LocalDateTime.now().isAfter(attempt.getDeadlineAt());
    }

    private LocalDateTime deadline(AssessmentTemplate template, LocalDateTime start) {
        boolean exam = "EXAM".equalsIgnoreCase(template.getExamMode());
        Integer minutes = template.getTimeLimitMinutes();
        if (!exam || minutes == null || minutes < 1) return template.getAvailableUntil();
        LocalDateTime fromDuration = start.plusMinutes(minutes);
        if (template.getAvailableUntil() != null && template.getAvailableUntil().isBefore(fromDuration)) {
            return template.getAvailableUntil();
        }
        return fromDuration;
    }

    private AssessmentTemplate published(UUID id) {
        AssessmentTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Template not found"));
        if (!"PUBLISHED".equalsIgnoreCase(template.getStatus())) {
            throw new BusinessException("This assessment is not published");
        }
        return template;
    }

    private Student student(UUID userId) {
        return studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
    }

    private boolean objective(String type) {
        return "MCQ".equalsIgnoreCase(type) || "TRUE_FALSE".equalsIgnoreCase(type) || "MULTI".equalsIgnoreCase(type);
    }

    private String write(List<String> values) {
        try {
            return JSON.writeValueAsString(values);
        } catch (Exception exception) {
            return "[]";
        }
    }

    private List<String> readList(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        try {
            var parsed = JSON.readTree(raw);
            if (!parsed.isArray()) return List.of();
            List<String> values = new ArrayList<>();
            parsed.forEach(node -> values.add(node.asText()));
            return values;
        } catch (Exception exception) {
            return List.of();
        }
    }
}
