package com.ptms.assessment;

import com.ptms.batch.Batch;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.batch.BatchRepository;
import com.ptms.common.FileStorageService;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.programme.Programme;
import com.ptms.recognition.RecognitionService;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.SessionTeacherAssignmentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import com.ptms.teacher.TeacherRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AssessmentService {

    private static final ObjectMapper JSON = new ObjectMapper();

    private final AssessmentTemplateRepository templateRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AssessmentCriteriaRepository criteriaRepository;
    private final AssessmentQuestionRepository questionRepository;
    private final AssessmentAnswerRepository answerRepository;
    private final StudentEvaluationRepository evaluationRepository;
    private final ProgrammeRepository programmeRepository;
    private final StudentRepository studentRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final BatchRepository batchRepository;
    private final TrainingSessionRepository sessionRepository;
    private final SessionTeacherAssignmentRepository sessionAssignmentRepository;
    private final UserRepository userRepository;
    private final RecognitionService recognitionService;
    private final FileStorageService fileStorageService;
    private final AssessmentAudienceRepository audienceRepository;
    private final TeacherRepository teacherRepository;

    @Transactional
    public Page<AssessmentDto.TemplateResponse> getTemplates(Pageable pageable, UUID userId, boolean studentCaller, Set<UUID> allowed) {
        templateRepository.findAll().stream()
                .filter(template -> "PUBLISHED".equals(template.getStatus()))
                .filter(template -> template.getTargetStudent() == null)
                .filter(template -> selectedStudents(template).isEmpty())
                .forEach(this::fillOpenAudience);
        UUID ownStudentId = null;
        if (studentCaller && userId != null) {
            ownStudentId = studentRepository.findByUserId(userId).map(Student::getId).orElse(null);
        }
        final UUID mine = ownStudentId;
        List<AssessmentTemplate> visible = templateRepository.findAll().stream()
                .sorted(Comparator.comparing(AssessmentTemplate::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .filter(template -> visibleTo(template, studentCaller, mine, allowed))
                .toList();
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), visible.size());
        List<AssessmentDto.TemplateResponse> page = start >= visible.size()
                ? List.of()
                : visible.subList(start, end).stream().map(this::mapTemplateToResponse).toList();
        return new PageImpl<>(page, pageable, visible.size());
    }

    private boolean visibleTo(AssessmentTemplate template, boolean studentCaller, UUID ownStudentId, Set<UUID> allowed) {
        Student target = template.getTargetStudent();
        java.util.Set<UUID> selected = selectedStudents(template);
        if (studentCaller) {
            if (!"PUBLISHED".equals(template.getStatus())) return false;
            if (!selected.isEmpty()) return ownStudentId != null && selected.contains(ownStudentId);
            return ownStudentId != null && openAssessmentVisible(template, ownStudentId);
        }
        if (!selected.isEmpty()) {
            if (allowed == null) return true;
            return selected.stream().anyMatch(studentId -> enrolmentRepository.findByStudentIdAndStatus(studentId, "ACTIVE")
                    .map(enrolment -> allowed.contains(enrolment.getBatch().getId()))
                    .orElse(false));
        }
        if (target == null || allowed == null) return true;
        return enrolmentRepository.findByStudentIdAndStatus(target.getId(), "ACTIVE")
                .map(enrolment -> allowed.contains(enrolment.getBatch().getId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public AssessmentDto.TemplateResponse getTemplateById(UUID id, UUID userId, boolean studentCaller, Set<UUID> allowed) {
        AssessmentTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + id));
        UUID ownStudentId = studentCaller && userId != null
                ? studentRepository.findByUserId(userId).map(Student::getId).orElse(null)
                : null;
        if (!visibleTo(template, studentCaller, ownStudentId, allowed)) {
            throw new BusinessException("That assessment is outside your access");
        }
        return mapTemplateToResponse(template);
    }

    @Transactional
    public AssessmentDto.TemplateResponse createTemplate(AssessmentDto.CreateTemplateRequest request, UUID userId, Set<UUID> allowed) {
        Programme programme = null;
        if (request.programmeId() != null) {
            programme = programmeRepository.findById(request.programmeId()).orElse(null);
        }

        User user = userId != null ? userRepository.findById(userId).orElse(null) : null;
        List<UUID> requestedStudents = request.studentIds() == null ? List.of() : request.studentIds().stream().filter(java.util.Objects::nonNull).distinct().toList();
        if (requestedStudents.isEmpty() && request.studentId() != null) {
            requestedStudents = List.of(request.studentId());
        }

        AssessmentTemplate template = AssessmentTemplate.builder()
                .programme(programme)
                .targetStudent(null)
                .title(request.title())
                .assessmentType(request.assessmentType().toUpperCase())
                .maxMarks(request.maxMarks() != null ? request.maxMarks() : BigDecimal.valueOf(100))
                .timeLimitMinutes(request.timeLimitMinutes())
                .scoreReveal(normalizeReveal(request.scoreReveal()))
                .scoreRevealMinutes(revealMinutes(request.scoreReveal(), request.scoreRevealMinutes()))
                .instructions(request.instructions())
                .examMode(normalizeMode(request.examMode()))
                .availableFrom(request.availableFrom())
                .availableUntil(request.availableUntil())
                .passMarks(request.passMarks())
                .maxAttempts(request.maxAttempts() == null || request.maxAttempts() < 1 ? 1 : Math.min(request.maxAttempts(), 10))
                .shuffleQuestions(Boolean.TRUE.equals(request.shuffleQuestions()))
                .shuffleOptions(Boolean.TRUE.equals(request.shuffleOptions()))
                .navigation("SEQUENTIAL".equalsIgnoreCase(request.navigation()) ? "SEQUENTIAL" : "FREE")
                .focusPolicy(normalizeFocus(request.focusPolicy()))
                .focusLimit(request.focusLimit())
                .releaseAnswers(Boolean.TRUE.equals(request.releaseAnswers()))
                .status("PUBLISHED")
                .createdByUser(user)
                .build();

        AssessmentTemplate saved = templateRepository.save(template);
        if (requestedStudents.isEmpty()) {
            if (fillOpenAudience(saved) == 0) {
                throw new BusinessException("No students are on your timetable yet");
            }
        }
        for (UUID studentId : requestedStudents) {
            Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));
            if (allowed != null) {
                var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
                if (enrolment.isEmpty() || !allowed.contains(enrolment.get().getBatch().getId())) {
                    throw new BusinessException("That record is outside the batches you can access");
                }
            }
            audienceRepository.save(AssessmentAudience.builder().template(saved).student(student).build());
        }
        List<AssessmentDto.QuestionDraft> drafts = request.questions() == null ? List.of() : request.questions().stream()
                .filter(item -> item.questionText() != null && !item.questionText().isBlank())
                .toList();
        if (drafts.isEmpty()) {
            drafts = List.of(new AssessmentDto.QuestionDraft(
                    request.questionText(), request.questionType(), request.options(), request.correctAnswer(), null, null, null, null, null, null, null));
        }
        BigDecimal max = saved.getMaxMarks() != null ? saved.getMaxMarks() : BigDecimal.valueOf(20);
        List<BigDecimal> questionMarks = questionMarksWithinTotal(drafts, max);
        int order = 1;
        int draftIndex = 0;
        for (AssessmentDto.QuestionDraft draft : drafts) {
            String questionType = draft.questionType() == null ? "PARAGRAPH" : draft.questionType().trim().toUpperCase();
            if (!allowedQuestionType(questionType)) {
                questionType = "PARAGRAPH";
            }
            String prompt = draft.questionText() == null || draft.questionText().isBlank()
                    ? ("FILE".equals(questionType) ? "Upload your file." : "SPEAK".equals(questionType) ? "Record your answer." : "IMAGE".equals(questionType) ? "Look at the image." : "LISTEN".equals(questionType) ? "Listen to the clip, then write your answer." : "Write your response.")
                    : draft.questionText().trim();
            boolean choice = "MCQ".equals(questionType) || "MULTI".equals(questionType);
            String options = choice ? jsonOptions(draft.options()) : null;
            if ("MCQ".equals(questionType) && (options == null || draft.correctAnswer() == null || draft.correctAnswer().isBlank())) {
                throw new BusinessException("Each multiple-choice question needs at least two options and a correct option");
            }
            if ("MULTI".equals(questionType) && (options == null || draft.correctAnswer() == null || draft.correctAnswer().isBlank())) {
                throw new BusinessException("Each multiple-select question needs options and at least one correct option");
            }
            if ("LISTEN".equals(questionType) && (draft.audioBase64() == null || draft.audioBase64().isBlank())) {
                throw new BusinessException("Each listening question needs an audio clip");
            }
            String scoring = "PARTIAL".equalsIgnoreCase(draft.scoring()) ? "PARTIAL" : "ALL_OR_NOTHING";
            AssessmentQuestion question = questionRepository.save(AssessmentQuestion.builder()
                    .template(saved)
                    .questionText(prompt)
                    .questionType(questionType)
                    .options(options)
                    .correctAnswer(draft.correctAnswer() == null || draft.correctAnswer().isBlank() ? null : draft.correctAnswer().trim())
                    .marks(questionMarks.get(draftIndex++))
                    .explanation(draft.explanation())
                    .scoring(scoring)
                    .sortOrder(order++)
                    .build());
            if (draft.imageBase64() != null && !draft.imageBase64().isBlank()) {
                FileStorageService.Stored stored = fileStorageService.saveBytes(
                        decodeImage(draft.imageBase64()),
                        imageName(draft.imageFileName()),
                        "question-images");
                question.setImageName(stored.fileName());
                question.setImageKey(stored.storageKey());
                questionRepository.save(question);
            }
            if (draft.audioBase64() != null && !draft.audioBase64().isBlank()) {
                FileStorageService.Stored stored = fileStorageService.saveBytes(
                        decodeImage(draft.audioBase64()),
                        audioName(draft.audioFileName()),
                        "question-audio");
                question.setAudioName(stored.fileName());
                question.setAudioKey(stored.storageKey());
                questionRepository.save(question);
            }
            saved.getQuestions().add(question);
        }
        return mapTemplateToResponse(saved);
    }

    private List<BigDecimal> questionMarksWithinTotal(List<AssessmentDto.QuestionDraft> drafts, BigDecimal max) {
        BigDecimal explicit = BigDecimal.ZERO;
        int blanks = 0;
        for (AssessmentDto.QuestionDraft draft : drafts) {
            if (draft.marks() == null) {
                blanks++;
                continue;
            }
            if (draft.marks().compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessException("A question mark cannot be below 0");
            }
            if (draft.marks().compareTo(max) > 0) {
                throw new BusinessException("A question cannot be worth more than the total of " + plain(max));
            }
            explicit = explicit.add(draft.marks());
        }
        if (explicit.compareTo(max) > 0) {
            throw new BusinessException("Question marks add up to more than the total of " + plain(max));
        }
        BigDecimal remainder = max.subtract(explicit);
        if (blanks > 0 && remainder.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("The question marks already use the whole total of " + plain(max) + ". Lower a question before leaving another one blank.");
        }
        List<BigDecimal> marks = new ArrayList<>();
        BigDecimal share = blanks == 0 ? BigDecimal.ZERO : remainder.divide(BigDecimal.valueOf(blanks), 2, java.math.RoundingMode.DOWN);
        BigDecimal givenToBlanks = BigDecimal.ZERO;
        int blankSeen = 0;
        for (AssessmentDto.QuestionDraft draft : drafts) {
            if (draft.marks() != null) {
                marks.add(draft.marks());
                continue;
            }
            blankSeen++;
            BigDecimal next = blankSeen == blanks ? remainder.subtract(givenToBlanks) : share;
            givenToBlanks = givenToBlanks.add(next);
            marks.add(next);
        }
        return marks;
    }

    private String plain(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }

    @Transactional
    public AssessmentDto.AttemptResponse submitUpload(
            UUID templateId,
            String response,
            List<UUID> questionIds,
            List<String> answerTexts,
            List<UUID> fileQuestionIds,
            List<MultipartFile> files,
            UUID studentUserId
    ) {
        List<AssessmentDto.AttemptAnswerSubmission> answers = new java.util.ArrayList<>();
        if (questionIds != null) {
            for (int index = 0; index < questionIds.size(); index++) {
                String text = answerTexts != null && index < answerTexts.size() ? answerTexts.get(index) : "";
                answers.add(new AssessmentDto.AttemptAnswerSubmission(questionIds.get(index), text));
            }
        }
        AssessmentDto.AttemptResponse result = submitAttempt(
                new AssessmentDto.SubmitAttemptRequest(templateId, null, answers.isEmpty() ? null : answers, response),
                studentUserId
        );
        if (files == null || files.isEmpty()) {
            return result;
        }
        AssessmentAttempt attempt = attemptRepository.findById(result.id())
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found with id: " + result.id()));
        List<AssessmentAnswer> stored = answerRepository.findByAttemptId(attempt.getId());
        if (stored.isEmpty()) {
            throw new BusinessException("The response was saved without an answer to attach the file to");
        }
        for (int index = 0; index < files.size(); index++) {
            MultipartFile file = files.get(index);
            if (file == null || file.isEmpty()) continue;
            UUID questionId = fileQuestionIds != null && index < fileQuestionIds.size() ? fileQuestionIds.get(index) : null;
            AssessmentAnswer answer = stored.stream()
                    .filter(item -> questionId != null && item.getQuestion().getId().equals(questionId))
                    .findFirst()
                    .orElse(stored.get(0));
            FileStorageService.Stored storedFile = fileStorageService.save(file, "assessments");
            answer.setFileName(storedFile.fileName());
            answer.setStorageKey(storedFile.storageKey());
            if (answer.getAnswerText() == null || answer.getAnswerText().isBlank()) {
                answer.setAnswerText(storedFile.fileName());
            }
            answerRepository.save(answer);
        }
        List<AssessmentAnswer> refreshed = answerRepository.findByAttemptId(result.id());
        boolean missingVoice = refreshed.stream().anyMatch(answer ->
                "SPEAK".equalsIgnoreCase(answer.getQuestion().getQuestionType())
                        && (answer.getStorageKey() == null || answer.getStorageKey().isBlank()));
        if (missingVoice) {
            throw new BusinessException("Record your voice before you submit");
        }
        return result;
    }

    @Transactional(readOnly = true)
    public Download answerFile(UUID answerId, UUID userId, boolean studentCaller, Set<UUID> allowed) {
        AssessmentAnswer answer = answerRepository.findById(answerId)
                .orElseThrow(() -> new ResourceNotFoundException("Answer not found with id: " + answerId));
        if (answer.getStorageKey() == null) {
            throw new ResourceNotFoundException("This answer has no file");
        }
        Student owner = answer.getAttempt().getStudent();
        if (studentCaller) {
            Student caller = studentRepository.findByUserId(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
            if (!caller.getId().equals(owner.getId())) {
                throw new BusinessException("You can download only your own file");
            }
        } else if (!studentInScope(owner, allowed)) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        return new Download(fileStorageService.resolve(answer.getStorageKey()), answer.getFileName() == null ? "answer" : answer.getFileName());
    }

    public record Download(Path path, String fileName) {}

    @Transactional
    public AssessmentDto.AttemptResponse submitAttempt(AssessmentDto.SubmitAttemptRequest request, UUID studentUserId) {
        AssessmentTemplate template = templateRepository.findById(request.templateId())
                .orElseThrow(() -> new ResourceNotFoundException("Template not found with id: " + request.templateId()));

        Student student = studentRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found for user id: " + studentUserId));

        if (template.getTargetStudent() != null && !template.getTargetStudent().getId().equals(student.getId())) {
            throw new BusinessException("This assessment was set for another student");
        }
        List<AssessmentAttempt> earlier = attemptRepository.findAllByTemplateIdAndStudentId(template.getId(), student.getId());
        long finished = earlier.stream().filter(item -> item.getStatus() != null && !"IN_PROGRESS".equals(item.getStatus())).count();
        int allowedAttempts = template.getMaxAttempts() == null || template.getMaxAttempts() < 1 ? 1 : template.getMaxAttempts();
        if (finished >= allowedAttempts) {
            throw new BusinessException("You have used every attempt for this assessment");
        }
        List<AssessmentQuestion> questions = new java.util.ArrayList<>(questionRepository.findByTemplateId(template.getId()));
        String written = request.response() == null ? "" : request.response().trim();
        if (questions.isEmpty()) {
            if (written.isBlank() && request.answers() != null) {
                written = request.answers().stream()
                        .map(AssessmentDto.AttemptAnswerSubmission::answerText)
                        .filter(text -> text != null && !text.isBlank())
                        .findFirst()
                        .orElse("");
            }
            if (written.isBlank()) {
                throw new BusinessException("Write a response before you submit.");
            }
            AssessmentQuestion created = questionRepository.save(AssessmentQuestion.builder()
                    .template(template)
                    .questionText("Write your response.")
                    .questionType("PARAGRAPH")
                    .marks(template.getMaxMarks() != null ? template.getMaxMarks() : BigDecimal.valueOf(20))
                    .sortOrder(1)
                    .build());
            questions.add(created);
        }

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
                .attemptNumber((int) finished + 1)
                .build();

        AssessmentAttempt saved = attemptRepository.save(attempt);
        BigDecimal total = BigDecimal.ZERO;
        boolean needsTrainer = false;
        if (request.answers() == null || request.answers().isEmpty()) {
            if (written.isBlank()) {
                throw new BusinessException("Write a response before you submit.");
            }
            needsTrainer = true;
            answerRepository.save(AssessmentAnswer.builder()
                    .attempt(saved)
                    .question(questions.get(0))
                    .answerText(written)
                    .build());
        } else if (request.answers() != null) {
            for (AssessmentDto.AttemptAnswerSubmission submitted : request.answers()) {
                AssessmentQuestion question = submitted.questionId() == null
                        ? questions.get(0)
                        : questionRepository.findById(submitted.questionId())
                        .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + submitted.questionId()));
                if (!question.getTemplate().getId().equals(template.getId())) {
                    throw new BusinessException("That question does not belong to this assessment");
                }
                BigDecimal awarded = null;
                boolean objective = "MCQ".equalsIgnoreCase(question.getQuestionType())
                        || "TRUE_FALSE".equalsIgnoreCase(question.getQuestionType())
                        || "MULTI".equalsIgnoreCase(question.getQuestionType());
                String text = submitted.answerText();
                if (!objective) {
                    needsTrainer = true;
                    if ("SPEAK".equalsIgnoreCase(question.getQuestionType()) && (text == null || text.isBlank())) {
                        text = "Voice recording";
                    }
                } else {
                    awarded = objectiveAward(question, text);
                    total = total.add(awarded);
                }
                answerRepository.save(AssessmentAnswer.builder()
                        .attempt(saved)
                        .question(question)
                        .answerText(text)
                        .marksAwarded(awarded)
                        .build());
            }
        }
        if (!needsTrainer) {
            saved.setTotalScore(total);
            saved.setStatus("EVALUATED");
            saved = attemptRepository.save(saved);
        }
        recognitionService.award(student, "ATTEMPT:" + saved.getId(), "ASSESSMENT", 8, "Submitted " + template.getTitle());

        return toAttemptResponse(saved, true);
    }

    @Transactional
    public AssessmentDto.CriteriaResponse addCriterion(UUID templateId, AssessmentDto.CreateCriterionRequest request) {
        AssessmentTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Template not found with id: " + templateId));
        BigDecimal existing = criteriaRepository.findByTemplateId(templateId).stream()
                .map(item -> item.getMaxMarks() != null ? item.getMaxMarks() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal next = existing.add(request.maxMarks());
        if (template.getMaxMarks() != null && next.compareTo(template.getMaxMarks()) > 0) {
            throw new BusinessException("Criteria marks exceed the assessment maximum of " + template.getMaxMarks());
        }
        AssessmentCriteria saved = criteriaRepository.save(AssessmentCriteria.builder()
                .template(template)
                .criterionName(request.criterionName().trim())
                .maxMarks(request.maxMarks())
                .description(request.description())
                .sortOrder(criteriaRepository.findByTemplateId(templateId).size() + 1)
                .build());
        return new AssessmentDto.CriteriaResponse(saved.getId(), saved.getCriterionName(), saved.getMaxMarks(), saved.getDescription(), saved.getSortOrder());
    }

    @Transactional
    public AssessmentDto.QuestionResponse addQuestion(UUID templateId, AssessmentDto.CreateQuestionRequest request) {
        AssessmentTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Template not found with id: " + templateId));
        String questionType = request.questionType().trim().toUpperCase();
        boolean choice = "MCQ".equals(questionType) || "MULTI".equals(questionType);
        String options = choice ? jsonOptions(request.options()) : null;
        if (choice && options == null) {
            throw new BusinessException("A choice question needs at least two options");
        }
        BigDecimal max = template.getMaxMarks() != null ? template.getMaxMarks() : BigDecimal.valueOf(20);
        BigDecimal marks = request.marks() != null ? request.marks() : BigDecimal.ONE;
        if (marks.compareTo(BigDecimal.ZERO) < 0 || marks.compareTo(max) > 0) {
            throw new BusinessException("A question cannot be worth more than the total of " + plain(max));
        }
        BigDecimal existing = questionRepository.findByTemplateId(templateId).stream()
                .map(item -> item.getMarks() != null ? item.getMarks() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (existing.add(marks).compareTo(max) > 0) {
            throw new BusinessException("Question marks add up to more than the total of " + plain(max));
        }
        AssessmentQuestion saved = questionRepository.save(AssessmentQuestion.builder()
                .template(template)
                .questionText(request.questionText().trim())
                .questionType(questionType)
                .options(options)
                .correctAnswer(request.correctAnswer())
                .marks(marks)
                .explanation(request.explanation())
                .scoring("PARTIAL".equalsIgnoreCase(request.scoring()) ? "PARTIAL" : "ALL_OR_NOTHING")
                .sortOrder(questionRepository.findByTemplateId(templateId).size() + 1)
                .build());
        return new AssessmentDto.QuestionResponse(saved.getId(), saved.getQuestionText(), saved.getQuestionType(), saved.getOptions(), saved.getMarks(), saved.getSortOrder(), saved.getExplanation(), saved.getScoring(), saved.getImageKey() != null && !saved.getImageKey().isBlank());
    }

    @Transactional(readOnly = true)
    public List<AssessmentDto.AttemptResponse> getMyAttempts(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        return attemptRepository.findByStudentId(student.getId()).stream()
                .map(attempt -> toAttemptResponse(attempt, true))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AssessmentDto.AttemptReview> getTemplateAttempts(UUID templateId, Set<UUID> allowed) {
        AssessmentTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + templateId));
        if (!visibleTo(template, false, null, allowed)) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        List<AssessmentQuestion> questions = new java.util.ArrayList<>(questionRepository.findByTemplateId(template.getId()));
        questions.sort(java.util.Comparator.comparing(question -> question.getSortOrder() == null ? 0 : question.getSortOrder()));
        return attemptRepository.findByTemplateId(templateId).stream()
                .map(attempt -> new AssessmentDto.AttemptReview(
                        attempt.getId(),
                        attempt.getStudent().getId(),
                        attempt.getStudent().getUser().getFullName(),
                        attempt.getTotalScore(),
                        template.getMaxMarks(),
                        attempt.getStatus(),
                        attempt.getTrainerComments(),
                        reviewAnswers(attempt, questions),
                        isAutoGraded(template.getId()),
                        attempt.getFocusCount() == null ? 0 : attempt.getFocusCount(),
                        Boolean.TRUE.equals(attempt.getFlagged()),
                        attempt.getStartedAt(),
                        attempt.getCompletedAt(),
                        attempt.getDeadlineAt(),
                        attempt.getAutoSubmitReason()
                ))
                .toList();
    }

    @Transactional
    public AssessmentDto.AttemptResponse gradeAttempt(UUID attemptId, AssessmentDto.GradeAttemptRequest request, UUID evaluatorUserId, Set<UUID> allowed) {
        AssessmentAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found with id: " + attemptId));
        if (!visibleTo(attempt.getTemplate(), false, null, allowed)) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        if ("IN_PROGRESS".equals(attempt.getStatus())) {
            throw new BusinessException("This student is still in the exam. Grade the paper after they submit");
        }
        if ("EVALUATED".equals(attempt.getStatus())) {
            throw new BusinessException("This assessment has already been graded");
        }
        if (request.questions() == null || request.questions().isEmpty()) {
            throw new BusinessException("Enter a mark for each question");
        }
        List<AssessmentQuestion> questions = questionRepository.findByTemplateId(attempt.getTemplate().getId());
        BigDecimal total = BigDecimal.ZERO;
        for (AssessmentQuestion question : questions) {
            AssessmentDto.QuestionMark mark = request.questions().stream()
                    .filter(item -> question.getId().equals(item.questionId()))
                    .findFirst()
                    .orElseThrow(() -> new BusinessException("Enter a mark for every question"));
            if (mark.marks().compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessException("A question mark cannot be below zero");
            }
            BigDecimal questionMax = question.getMarks();
            if (questionMax != null && mark.marks().compareTo(questionMax) > 0) {
                throw new BusinessException("The mark for \"" + question.getQuestionText() + "\" cannot be above " + questionMax);
            }
            AssessmentAnswer answer = answerRepository.findByAttemptIdAndQuestionId(attempt.getId(), question.getId())
                    .orElseGet(() -> AssessmentAnswer.builder().attempt(attempt).question(question).build());
            answer.setMarksAwarded(mark.marks());
            answerRepository.save(answer);
            total = total.add(mark.marks());
        }
        BigDecimal paperMax = attempt.getTemplate().getMaxMarks();
        if (paperMax != null && total.compareTo(paperMax) > 0) {
            throw new BusinessException("The total cannot be above " + paperMax);
        }
        attempt.setTotalScore(total);
        attempt.setTrainerComments(request.comments());
        attempt.setStatus("EVALUATED");
        attempt.setEvaluatedBy(evaluatorUserId != null ? userRepository.findById(evaluatorUserId).orElse(null) : null);
        AssessmentAttempt saved = attemptRepository.save(attempt);
        return toAttemptResponse(saved, false);
    }

    private List<AssessmentDto.AnswerReview> reviewAnswers(AssessmentAttempt attempt, List<AssessmentQuestion> questions) {
        List<AssessmentAnswer> stored = answerRepository.findByAttemptId(attempt.getId());
        List<AssessmentQuestion> paper = new java.util.ArrayList<>(questions);
        if (paper.isEmpty()) {
            stored.forEach(answer -> paper.add(answer.getQuestion()));
        }
        return paper.stream()
                .map(question -> {
                    AssessmentAnswer answer = stored.stream()
                            .filter(item -> item.getQuestion().getId().equals(question.getId()))
                            .findFirst()
                            .orElse(null);
                    return new AssessmentDto.AnswerReview(
                            answer == null ? null : answer.getId(),
                            question.getQuestionText(),
                            answer == null ? null : answer.getAnswerText(),
                            answer == null ? null : answer.getFileName(),
                            question.getQuestionType(),
                            question.getMarks(),
                            answer == null ? null : answer.getMarksAwarded(),
                            question.getCorrectAnswer(),
                            question.getId(),
                            question.getImageKey() != null && !question.getImageKey().isBlank(),
                            question.getAudioKey() != null && !question.getAudioKey().isBlank()
                    );
                })
                .toList();
    }

    @Transactional
    public void deleteTemplate(UUID templateId, Set<UUID> allowed) {
        AssessmentTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + templateId));
        if (!visibleTo(template, false, null, allowed)) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        List<AssessmentAttempt> attempts = attemptRepository.findByTemplateId(templateId);
        attemptRepository.deleteAll(attempts);
        attemptRepository.flush();
        for (AssessmentCriteria criterion : criteriaRepository.findByTemplateId(templateId)) {
            evaluationRepository.deleteByCriterion_Id(criterion.getId());
        }
        templateRepository.delete(template);
    }

    private boolean studentInScope(Student student, Set<UUID> allowed) {
        if (student == null) return false;
        if (allowed == null) return true;
        return enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE")
                .map(enrolment -> allowed.contains(enrolment.getBatch().getId()))
                .orElse(false);
    }

    @Transactional
    public void evaluateStudent(AssessmentDto.EvaluateStudentRequest request, UUID evaluatorUserId, Set<UUID> allowed) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));
        if (allowed != null) {
            var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
            if (enrolment.isEmpty() || !allowed.contains(enrolment.get().getBatch().getId())) {
                throw new BusinessException("That record is outside the batches you can access");
            }
        }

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
                ? t.getQuestions().stream().map(q -> new AssessmentDto.QuestionResponse(q.getId(), q.getQuestionText(), q.getQuestionType(), q.getOptions(), q.getMarks(), q.getSortOrder(), q.getExplanation(), q.getScoring(), q.getImageKey() != null && !q.getImageKey().isBlank())).collect(Collectors.toList())
                : List.of();

        int waiting = 0;
        int live = 0;
        int graded = 0;
        for (AssessmentAttempt attempt : attemptRepository.findByTemplateId(t.getId())) {
            if ("SUBMITTED".equals(attempt.getStatus()) || "AUTO_SUBMITTED".equals(attempt.getStatus())) waiting++;
            else if ("IN_PROGRESS".equals(attempt.getStatus())) live++;
            else if ("EVALUATED".equals(attempt.getStatus())) graded++;
        }

        return new AssessmentDto.TemplateResponse(
                t.getId(),
                t.getProgramme() != null ? t.getProgramme().getId() : null,
                t.getTitle(),
                t.getAssessmentType(),
                t.getMaxMarks(),
                t.getTimeLimitMinutes(),
                t.getStatus(),
                t.getTargetStudent() != null ? t.getTargetStudent().getId() : null,
                t.getTargetStudent() != null ? t.getTargetStudent().getUser().getFullName() : null,
                criteria,
                questions,
                t.getCreatedAt(),
                t.getCreatedByUser() != null ? t.getCreatedByUser().getFullName() : null,
                t.getPromptAudioKey() != null && !t.getPromptAudioKey().isBlank(),
                t.getScoreReveal() == null ? "IMMEDIATE" : t.getScoreReveal(),
                t.getScoreRevealMinutes(),
                audienceLabel(t),
                t.getInstructions(),
                t.getExamMode() == null ? "PRACTICE" : t.getExamMode(),
                t.getAvailableFrom(),
                t.getAvailableUntil(),
                t.getPassMarks(),
                t.getMaxAttempts() == null ? 1 : t.getMaxAttempts(),
                Boolean.TRUE.equals(t.getShuffleQuestions()),
                Boolean.TRUE.equals(t.getShuffleOptions()),
                t.getNavigation() == null ? "FREE" : t.getNavigation(),
                t.getFocusPolicy() == null ? "OFF" : t.getFocusPolicy(),
                t.getFocusLimit(),
                Boolean.TRUE.equals(t.getReleaseAnswers()),
                waiting,
                live,
                graded
        );
    }

    @Transactional(readOnly = true)
    public AssessmentDto.AttemptResult studentResult(UUID attemptId, UUID userId) {
        AssessmentAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found"));
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        if (!attempt.getStudent().getId().equals(student.getId())) {
            throw new BusinessException("You can open only your own result");
        }
        if ("IN_PROGRESS".equals(attempt.getStatus())) {
            throw new BusinessException("Submit the assessment before you open the result");
        }
        AssessmentDto.AttemptResponse summary = toAttemptResponse(attempt, true);
        boolean released = Boolean.TRUE.equals(summary.scoreVisible());
        List<AssessmentAnswer> stored = answerRepository.findByAttemptId(attempt.getId());
        List<AssessmentDto.ResultAnswer> answers = questionRepository.findByTemplateId(attempt.getTemplate().getId()).stream()
                .sorted(java.util.Comparator.comparing(question -> question.getSortOrder() == null ? 0 : question.getSortOrder()))
                .map(question -> {
                    AssessmentAnswer answer = stored.stream().filter(item -> item.getQuestion().getId().equals(question.getId())).findFirst().orElse(null);
                    boolean objective = "MCQ".equalsIgnoreCase(question.getQuestionType())
                            || "MULTI".equalsIgnoreCase(question.getQuestionType())
                            || "TRUE_FALSE".equalsIgnoreCase(question.getQuestionType());
                    return new AssessmentDto.ResultAnswer(
                            question.getQuestionText(),
                            question.getQuestionType(),
                            answer == null ? null : answer.getAnswerText(),
                            released && objective ? question.getCorrectAnswer() : null,
                            question.getMarks(),
                            answer == null ? null : answer.getMarksAwarded()
                    );
                })
                .toList();
        return new AssessmentDto.AttemptResult(
                attempt.getId(),
                attempt.getTemplate().getTitle(),
                summary.totalScore(),
                attempt.getTemplate().getMaxMarks(),
                summary.passed(),
                released ? attempt.getTrainerComments() : null,
                released,
                answers
        );
    }

    private java.util.Set<UUID> selectedStudents(AssessmentTemplate template) {
        java.util.Set<UUID> ids = new java.util.LinkedHashSet<>();
        audienceRepository.findByTemplateId(template.getId()).forEach(row -> ids.add(row.getStudent().getId()));
        if (template.getTargetStudent() != null) ids.add(template.getTargetStudent().getId());
        return ids;
    }

    private String audienceLabel(AssessmentTemplate template) {
        List<String> names = audienceRepository.findByTemplateId(template.getId()).stream()
                .map(row -> row.getStudent().getUser().getFullName())
                .filter(name -> name != null && !name.isBlank())
                .toList();
        if (names.isEmpty() && template.getTargetStudent() != null) {
            return "Only " + template.getTargetStudent().getUser().getFullName();
        }
        if (names.isEmpty()) return "Every student in the scheduled batches";
        if (names.size() == openRoster(template).size()) return "Every student in the scheduled batches";
        if (names.size() == 1) return "Only " + names.get(0);
        return "Group of " + names.size();
    }

    private int fillOpenAudience(AssessmentTemplate template) {
        int added = 0;
        for (Student student : openRoster(template)) {
            audienceRepository.save(AssessmentAudience.builder().template(template).student(student).build());
            added++;
        }
        return added;
    }

    private List<Student> openRoster(AssessmentTemplate template) {
        LinkedHashMap<UUID, Student> students = new LinkedHashMap<>();
        User creator = template.getCreatedByUser();
        if (creator != null) {
            var trainer = teacherRepository.findByUserId(creator.getId());
            if (trainer.isPresent()) {
                sessionAssignmentRepository.findByTeacherId(trainer.get().getId()).forEach(row -> {
                    if (row.getSession() == null || row.getSession().getBatch() == null) return;
                    enrolmentRepository.findActiveWithStudentByBatchId(row.getSession().getBatch().getId())
                            .forEach(enrolment -> students.putIfAbsent(enrolment.getStudent().getId(), enrolment.getStudent()));
                });
                return List.copyOf(students.values());
            }
        }
        Programme programme = template.getProgramme();
        List<Batch> batches = programme != null ? batchRepository.findByProgrammeId(programme.getId()) : batchRepository.findAll();
        for (Batch batch : batches) {
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId())
                    .forEach(enrolment -> students.putIfAbsent(enrolment.getStudent().getId(), enrolment.getStudent()));
        }
        return List.copyOf(students.values());
    }

    public void assertStudentMayTake(AssessmentTemplate template, Student student) {
        if (template.getTargetStudent() != null && !template.getTargetStudent().getId().equals(student.getId())) {
            throw new BusinessException("This assessment was set for another student");
        }
        java.util.Set<UUID> selected = selectedStudents(template);
        if (!selected.isEmpty() && !selected.contains(student.getId())) {
            throw new BusinessException("This assessment was set for another group");
        }
        if (selected.isEmpty() && !openAssessmentVisible(template, student.getId())) {
            throw new BusinessException("This assessment is not on your timetable");
        }
    }

    private boolean openAssessmentVisible(AssessmentTemplate template, UUID studentId) {
        return openRoster(template).stream().anyMatch(student -> student.getId().equals(studentId));
    }

    private byte[] decodeImage(String raw) {
        String data = raw.trim();
        int comma = data.indexOf(',');
        if (data.startsWith("data:") && comma >= 0) data = data.substring(comma + 1);
        try {
            return java.util.Base64.getDecoder().decode(data);
        } catch (IllegalArgumentException ex) {
            throw new BusinessException("The image could not be read");
        }
    }

    private String audioName(String name) {
        String file = name == null ? "" : name.toLowerCase();
        if (file.endsWith(".mp3") || file.endsWith(".wav") || file.endsWith(".m4a") || file.endsWith(".ogg") || file.endsWith(".webm")) {
            return name;
        }
        throw new BusinessException("Use an MP3, WAV, M4A, OGG, or WEBM audio file");
    }

    private String imageName(String name) {
        String file = name == null ? "" : name.toLowerCase();
        if (file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".jpeg") || file.endsWith(".gif") || file.endsWith(".webp")) {
            return name;
        }
        throw new BusinessException("Use a PNG, JPG, GIF, or WEBP image");
    }

    private boolean allowedQuestionType(String questionType) {
        return List.of("PARAGRAPH", "SHORT_ANSWER", "FILE", "MCQ", "MULTI", "TRUE_FALSE", "SPEAK", "IMAGE", "LISTEN").contains(questionType);
    }

    @Transactional
    public void saveQuestionImage(UUID questionId, MultipartFile file, Set<UUID> allowed) {
        AssessmentQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        if (!visibleTo(question.getTemplate(), false, null, allowed)) {
            throw new BusinessException("That assessment is outside your access");
        }
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Choose an image file");
        }
        String incoming = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        if (!(incoming.endsWith(".png") || incoming.endsWith(".jpg") || incoming.endsWith(".jpeg") || incoming.endsWith(".gif") || incoming.endsWith(".webp"))) {
            throw new BusinessException("Use a PNG, JPG, GIF, or WEBP image");
        }
        FileStorageService.Stored stored = fileStorageService.save(file, "question-images");
        question.setImageName(stored.fileName());
        question.setImageKey(stored.storageKey());
        questionRepository.save(question);
    }

    @Transactional(readOnly = true)
    public Download questionImage(UUID questionId, UUID userId, boolean studentCaller, Set<UUID> allowed) {
        AssessmentQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        UUID ownStudentId = studentCaller && userId != null
                ? studentRepository.findByUserId(userId).map(Student::getId).orElse(null)
                : null;
        if (!visibleTo(question.getTemplate(), studentCaller, ownStudentId, allowed)) {
            throw new BusinessException("That assessment is outside your access");
        }
        if (question.getImageKey() == null || question.getImageKey().isBlank()) {
            throw new ResourceNotFoundException("This question has no image");
        }
        String name = question.getImageName() == null ? "question.png" : question.getImageName();
        return new Download(fileStorageService.resolve(question.getImageKey()), name);
    }

    @Transactional(readOnly = true)
    public Download questionAudio(UUID questionId, UUID userId, boolean studentCaller, Set<UUID> allowed) {
        AssessmentQuestion question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found"));
        UUID ownStudentId = studentCaller && userId != null
                ? studentRepository.findByUserId(userId).map(Student::getId).orElse(null)
                : null;
        if (!visibleTo(question.getTemplate(), studentCaller, ownStudentId, allowed)) {
            throw new BusinessException("That assessment is outside your access");
        }
        if (question.getAudioKey() == null || question.getAudioKey().isBlank()) {
            throw new ResourceNotFoundException("This question has no audio");
        }
        String name = question.getAudioName() == null ? "question.mp3" : question.getAudioName();
        return new Download(fileStorageService.resolve(question.getAudioKey()), name);
    }

    @Transactional
    public AssessmentDto.TemplateResponse saveTemplatePrompt(UUID id, MultipartFile file, Set<UUID> allowed) {
        AssessmentTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + id));
        if (!visibleTo(template, false, null, allowed)) {
            throw new BusinessException("That assessment is outside your access");
        }
        FileStorageService.Stored stored = fileStorageService.save(file, "assessment-prompts");
        template.setPromptAudioName(stored.fileName());
        template.setPromptAudioKey(stored.storageKey());
        return mapTemplateToResponse(templateRepository.save(template));
    }

    @Transactional(readOnly = true)
    public Download templatePrompt(UUID id, UUID userId, boolean studentCaller, Set<UUID> allowed) {
        AssessmentTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + id));
        UUID ownStudentId = studentCaller && userId != null
                ? studentRepository.findByUserId(userId).map(Student::getId).orElse(null)
                : null;
        if (!visibleTo(template, studentCaller, ownStudentId, allowed)) {
            throw new BusinessException("That assessment is outside your access");
        }
        if (template.getPromptAudioKey() == null || template.getPromptAudioKey().isBlank()) {
            throw new ResourceNotFoundException("This assessment has no recording");
        }
        String name = template.getPromptAudioName() == null ? "prompt.webm" : template.getPromptAudioName();
        return new Download(fileStorageService.resolve(template.getPromptAudioKey()), name);
    }

    public AssessmentDto.AttemptResponse toAttemptResponse(AssessmentAttempt saved, boolean forStudent) {
        boolean auto = isAutoGraded(saved.getTemplate().getId());
        LocalDateTime available = scoreAvailableAt(saved);
        String reveal = saved.getTemplate().getScoreReveal() == null ? "IMMEDIATE" : saved.getTemplate().getScoreReveal();
        boolean manualHold = forStudent && "MANUAL".equals(reveal) && !"EVALUATED".equals(saved.getStatus());
        boolean visible = !forStudent || (!manualHold && saved.getTotalScore() != null && (available == null || !LocalDateTime.now().isBefore(available)));
        int answered = (int) answerRepository.findByAttemptId(saved.getId()).stream()
                .filter(answer -> (answer.getAnswerText() != null && !answer.getAnswerText().isBlank()) || (answer.getStorageKey() != null && !answer.getStorageKey().isBlank()))
                .count();
        int questions = questionRepository.findByTemplateId(saved.getTemplate().getId()).size();
        Boolean passed = null;
        if (visible && saved.getTotalScore() != null && saved.getTemplate().getPassMarks() != null) {
            passed = saved.getTotalScore().compareTo(saved.getTemplate().getPassMarks()) >= 0;
        }
        return new AssessmentDto.AttemptResponse(
                saved.getId(),
                saved.getTemplate().getId(),
                saved.getTemplate().getTitle(),
                saved.getStudent().getId(),
                saved.getStudent().getUser().getFullName(),
                visible ? saved.getTotalScore() : null,
                saved.getStatus(),
                saved.getStartedAt(),
                saved.getCompletedAt(),
                saved.getTrainerComments(),
                visible,
                available,
                auto,
                saved.getDeadlineAt(),
                saved.getFocusCount() == null ? 0 : saved.getFocusCount(),
                Boolean.TRUE.equals(saved.getFlagged()),
                saved.getAttemptNumber() == null ? 1 : saved.getAttemptNumber(),
                saved.getAutoSubmitReason(),
                answered,
                questions,
                passed
        );
    }

    private boolean isAutoGraded(UUID templateId) {
        List<AssessmentQuestion> questions = questionRepository.findByTemplateId(templateId);
        return !questions.isEmpty() && questions.stream().allMatch(question -> {
            String type = question.getQuestionType() == null ? "" : question.getQuestionType();
            return "MCQ".equalsIgnoreCase(type) || "TRUE_FALSE".equalsIgnoreCase(type) || "MULTI".equalsIgnoreCase(type);
        });
    }

    private LocalDateTime scoreAvailableAt(AssessmentAttempt attempt) {
        int minutes = attempt.getTemplate().getScoreRevealMinutes() == null ? 0 : attempt.getTemplate().getScoreRevealMinutes();
        String mode = attempt.getTemplate().getScoreReveal() == null ? "IMMEDIATE" : attempt.getTemplate().getScoreReveal();
        if ("AFTER_5_MINUTES".equals(mode)) minutes = 5;
        if ("IMMEDIATE".equals(mode)) minutes = 0;
        LocalDateTime base = attempt.getCompletedAt() != null ? attempt.getCompletedAt() : attempt.getStartedAt();
        if (base == null || minutes <= 0) return base;
        return base.plusMinutes(minutes);
    }

    private String normalizeReveal(String raw) {
        String reveal = raw == null ? "IMMEDIATE" : raw.trim().toUpperCase();
        if (!List.of("IMMEDIATE", "AFTER_5_MINUTES", "CUSTOM", "MANUAL").contains(reveal)) {
            return "IMMEDIATE";
        }
        return reveal;
    }

    private Integer revealMinutes(String raw, Integer requested) {
        String reveal = normalizeReveal(raw);
        if ("IMMEDIATE".equals(reveal) || "MANUAL".equals(reveal)) return 0;
        if ("AFTER_5_MINUTES".equals(reveal)) return 5;
        int minutes = requested == null ? 0 : requested;
        if (minutes < 1 || minutes > 10080) {
            throw new BusinessException("Enter a wait from 1 minute up to 7 days before the score is shown");
        }
        return minutes;
    }

    private String normalizeMode(String raw) {
        return "EXAM".equalsIgnoreCase(raw) ? "EXAM" : "PRACTICE";
    }

    private String normalizeFocus(String raw) {
        String value = raw == null ? "OFF" : raw.trim().toUpperCase();
        return List.of("OFF", "WARN", "FLAG", "AUTOSUBMIT").contains(value) ? value : "OFF";
    }

    BigDecimal objectiveAward(AssessmentQuestion question, String text) {
        BigDecimal marks = question.getMarks() == null ? BigDecimal.ZERO : question.getMarks();
        if (text == null || text.isBlank() || question.getCorrectAnswer() == null || question.getCorrectAnswer().isBlank()) {
            return BigDecimal.ZERO;
        }
        if ("MULTI".equalsIgnoreCase(question.getQuestionType())) {
            java.util.Set<String> correct = choiceSet(question.getCorrectAnswer());
            java.util.Set<String> picked = choiceSet(text);
            if (correct.isEmpty()) return BigDecimal.ZERO;
            if (!"PARTIAL".equalsIgnoreCase(question.getScoring())) {
                return picked.equals(correct) ? marks : BigDecimal.ZERO;
            }
            long right = picked.stream().filter(correct::contains).count();
            long wrong = picked.stream().filter(item -> !correct.contains(item)).count();
            double ratio = Math.max(0d, right - wrong) / (double) correct.size();
            return marks.multiply(BigDecimal.valueOf(ratio)).setScale(2, java.math.RoundingMode.HALF_UP);
        }
        return question.getCorrectAnswer().trim().equalsIgnoreCase(text.trim()) ? marks : BigDecimal.ZERO;
    }

    private java.util.Set<String> choiceSet(String raw) {
        java.util.Set<String> values = new java.util.LinkedHashSet<>();
        if (raw == null || raw.isBlank()) return values;
        String trimmed = raw.trim();
        if (trimmed.startsWith("[")) {
            try {
                var parsed = JSON.readTree(trimmed);
                if (parsed.isArray()) {
                    parsed.forEach(node -> {
                        String value = node.asText().trim();
                        if (!value.isEmpty()) values.add(value);
                    });
                    return values;
                }
            } catch (Exception ignored) {
                // Fall through to a plain split.
            }
        }
        for (String part : trimmed.split("\\r?\\n|\\||,")) {
            String value = part.trim();
            if (!value.isEmpty()) values.add(value);
        }
        return values;
    }

    private String jsonOptions(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        List<String> choices = List.of();
        if (trimmed.startsWith("[")) {
            try {
                var parsed = JSON.readTree(trimmed);
                if (parsed.isArray()) {
                    choices = java.util.stream.StreamSupport.stream(parsed.spliterator(), false)
                            .map(node -> node.asText().trim())
                            .filter(item -> !item.isEmpty())
                            .toList();
                }
            } catch (Exception ignored) {
                choices = List.of();
            }
        }
        if (choices.isEmpty()) {
            choices = java.util.Arrays.stream(trimmed.split("\\R|\\|"))
                    .map(String::trim)
                    .filter(item -> !item.isEmpty())
                    .toList();
        }
        if (choices.size() < 2) {
            return null;
        }
        try {
            return JSON.writeValueAsString(choices);
        } catch (com.fasterxml.jackson.core.JsonProcessingException ex) {
            throw new BusinessException("The options could not be saved");
        }
    }
}
