package com.ptms.assignment;

import com.ptms.audit.AuditService;
import com.ptms.common.FileStorageService;
import com.ptms.batch.Batch;
import com.ptms.batch.BatchRepository;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.curriculum.CurriculumModule;
import com.ptms.notification.NotificationService;
import com.ptms.recognition.RecognitionService;
import com.ptms.curriculum.CurriculumModuleRepository;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final CurriculumModuleRepository moduleRepository;
    private final BatchRepository batchRepository;
    private final StudentRepository studentRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final FileStorageService fileStorageService;
    private final AuditService auditService;
    private final RecognitionService recognitionService;
    private final AssignmentAudienceRepository audienceRepository;

    @Transactional(readOnly = true)
    public Page<AssignmentDto.Response> getAssignments(Pageable pageable, Set<UUID> allowed) {
        if (allowed == null) {
            return assignmentRepository.findAll(pageable).map(this::mapToResponse);
        }
        List<Assignment> visible = new ArrayList<>();
        for (UUID batchId : allowed) {
            visible.addAll(assignmentRepository.findByBatchId(batchId));
        }
        int start = (int) Math.min(pageable.getOffset(), visible.size());
        int end = Math.min(start + pageable.getPageSize(), visible.size());
        return new PageImpl<>(visible.subList(start, end).stream().map(this::mapToResponse).toList(), pageable, visible.size());
    }

    @Transactional(readOnly = true)
    public AssignmentDto.Response getAssignmentById(UUID id, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        assertAssignment(assignment, allowed);
        return mapToResponse(assignment);
    }

    @Transactional
    public AssignmentDto.Response createAssignment(AssignmentDto.CreateRequest request, UUID userId, Set<UUID> allowed) {
        CurriculumModule module = null;
        if (request.moduleId() != null) {
            module = moduleRepository.findById(request.moduleId()).orElse(null);
        }

        Batch batch = null;
        if (request.batchId() != null) {
            batch = batchRepository.findById(request.batchId()).orElse(null);
        }
        if (allowed != null && (batch == null || !allowed.contains(batch.getId()))) {
            throw new BusinessException("That record is outside the batches you can access");
        }

        User user = userId != null ? userRepository.findById(userId).orElse(null) : null;

        Assignment assignment = Assignment.builder()
                .module(module)
                .batch(batch)
                .title(request.title())
                .description(request.description())
                .instructions(request.instructions())
                .dueAt(request.dueAt())
                .allowResubmission(Boolean.TRUE.equals(request.allowResubmission()))
                .responseType(responseType(request.responseType()))
                .status("PUBLISHED")
                .createdByUser(user)
                .build();

        Assignment saved = assignmentRepository.save(assignment);
        List<UUID> requestedStudents = request.studentIds() == null ? List.of() : request.studentIds().stream().filter(java.util.Objects::nonNull).distinct().toList();
        java.util.Set<UUID> audience = new java.util.LinkedHashSet<>();
        for (UUID studentId : requestedStudents) {
            Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));
            var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
            if (batch == null || enrolment.isEmpty() || !batch.getId().equals(enrolment.get().getBatch().getId())) {
                throw new BusinessException("Choose students from the selected batch");
            }
            audienceRepository.save(AssignmentAudience.builder().assignment(saved).student(student).build());
            audience.add(student.getId());
        }
        if (batch != null) {
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                if (!audience.isEmpty() && !audience.contains(enrolment.getStudent().getId())) return;
                notificationService.createNotification(
                        enrolment.getStudent().getUser().getId(),
                        "New assignment",
                        saved.getTitle() + " is ready to submit.",
                        "ASSIGNMENT",
                        "ASSIGNMENT",
                        saved.getId()
                );
            });
        }
        attachImage(saved, request.imageFileName(), request.imageBase64());
        attachAudio(saved, request.audioFileName(), request.audioBase64());
        if ("LISTEN".equals(saved.getResponseType()) && (saved.getPromptAudioKey() == null || saved.getPromptAudioKey().isBlank())) {
            throw new BusinessException("A listening assignment needs an audio clip");
        }
        return mapToResponse(saved);
    }

    @Transactional
    public AssignmentDto.Response updateAssignment(UUID id, AssignmentDto.UpdateRequest request, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        assertAssignment(assignment, allowed);
        if (request.title() != null && !request.title().isBlank()) assignment.setTitle(request.title().trim());
        if (request.description() != null) assignment.setDescription(request.description());
        if (request.instructions() != null) assignment.setInstructions(request.instructions());
        if (request.dueAt() != null) assignment.setDueAt(request.dueAt());
        if (request.responseType() != null && !request.responseType().isBlank()) {
            assignment.setResponseType(responseType(request.responseType()));
        }
        attachImage(assignment, request.imageFileName(), request.imageBase64());
        attachAudio(assignment, request.audioFileName(), request.audioBase64());
        if ("LISTEN".equals(assignment.getResponseType()) && (assignment.getPromptAudioKey() == null || assignment.getPromptAudioKey().isBlank())) {
            throw new BusinessException("A listening assignment needs an audio clip");
        }
        return mapToResponse(assignmentRepository.save(assignment));
    }

    private void attachImage(Assignment assignment, String fileName, String imageBase64) {
        if (imageBase64 == null || imageBase64.isBlank()) return;
        String name = fileName == null ? "" : fileName.toLowerCase();
        if (!(name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".gif") || name.endsWith(".webp"))) {
            throw new BusinessException("Use a PNG, JPG, GIF, or WEBP image");
        }
        FileStorageService.Stored stored = fileStorageService.saveBytes(decodeImage(imageBase64), fileName, "assignment-images");
        assignment.setPromptImageName(stored.fileName());
        assignment.setPromptImageKey(stored.storageKey());
        assignmentRepository.save(assignment);
    }

    private void attachAudio(Assignment assignment, String fileName, String audioBase64) {
        if (audioBase64 == null || audioBase64.isBlank()) return;
        String name = fileName == null ? "" : fileName.toLowerCase();
        if (!(name.endsWith(".mp3") || name.endsWith(".wav") || name.endsWith(".m4a") || name.endsWith(".ogg") || name.endsWith(".webm"))) {
            throw new BusinessException("Use an MP3, WAV, M4A, OGG, or WEBM audio file");
        }
        FileStorageService.Stored stored = fileStorageService.saveBytes(decodeImage(audioBase64), fileName, "assignment-audio");
        assignment.setPromptAudioName(stored.fileName());
        assignment.setPromptAudioKey(stored.storageKey());
        assignmentRepository.save(assignment);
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

    @Transactional
    public AssignmentDto.SubmissionResponse submitAssignment(AssignmentDto.SubmitRequest request, UUID studentUserId) {
        Assignment assignment = assignmentRepository.findById(request.assignmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + request.assignmentId()));

        Student student = studentRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found for user: " + studentUserId));
        var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
        if (assignment.getBatch() == null || enrolment.isEmpty() || !assignment.getBatch().getId().equals(enrolment.get().getBatch().getId())) {
            throw new BusinessException("This assignment is not for your batch");
        }

        AssignmentSubmission submission = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), student.getId())
                .orElseGet(() -> AssignmentSubmission.builder()
                        .assignment(assignment)
                        .student(student)
                        .build());

        boolean alreadyFinal = submission.getId() != null && submission.getStatus() != null && !"DRAFT".equals(submission.getStatus());
        if (alreadyFinal) {
            throw new BusinessException("This assignment is already submitted. It cannot be sent again");
        }
        if ("EVALUATED".equals(submission.getStatus()) && !Boolean.TRUE.equals(assignment.getAllowResubmission())) {
            throw new BusinessException("This submission has already been evaluated");
        }

        if (request.content() != null) submission.setContent(request.content());
        if (request.fileName() != null) submission.setFileName(request.fileName());
        if (request.storageKey() != null) submission.setStorageKey(request.storageKey());
        if (request.audioName() != null) submission.setAudioName(request.audioName());
        if (request.audioKey() != null) submission.setAudioKey(request.audioKey());
        boolean draft = Boolean.TRUE.equals(request.draft());
        boolean hasContent = submission.getContent() != null && !submission.getContent().isBlank();
        boolean hasFile = submission.getStorageKey() != null && !submission.getStorageKey().isBlank();
        boolean hasAudio = submission.getAudioKey() != null && !submission.getAudioKey().isBlank();
        if (!draft && "SPEAK".equals(assignment.getResponseType()) && !hasAudio) {
            throw new BusinessException("Record your voice or upload an audio file before you submit");
        }
        if (!draft && !hasContent && !hasFile && !hasAudio) {
            throw new BusinessException("Write a response, attach a file, or record your voice before you submit");
        }
        submission.setSubmittedAt(LocalDateTime.now());
        submission.setStatus(draft ? "DRAFT" : "SUBMITTED");
        AssignmentSubmission saved = submissionRepository.save(submission);
        if (!"DRAFT".equals(saved.getStatus()) && !alreadyFinal) {
            boolean onTime = assignment.getDueAt() == null || !saved.getSubmittedAt().isAfter(assignment.getDueAt());
            recognitionService.award(
                    student,
                    "ASSIGN:" + assignment.getId() + ":" + student.getId(),
                    onTime ? "ASSIGNMENT_ON_TIME" : "ASSIGNMENT_LATE",
                    onTime ? 10 : 4,
                    (onTime ? "Submitted on time: " : "Submitted after the deadline: ") + assignment.getTitle()
            );
        }
        return mapSubmissionToResponse(saved);
    }

    @Transactional
    public AssignmentDto.SubmissionResponse submitFile(UUID assignmentId, String content, boolean draft, MultipartFile file, MultipartFile audio, UUID studentUserId) {
        FileStorageService.Stored stored = file != null && !file.isEmpty() ? fileStorageService.save(file, "assignments") : null;
        FileStorageService.Stored voice = audio != null && !audio.isEmpty() ? fileStorageService.save(audio, "assignment-audio") : null;
        return submitAssignment(new AssignmentDto.SubmitRequest(
                assignmentId,
                content,
                stored == null ? null : stored.fileName(),
                stored == null ? null : stored.storageKey(),
                draft,
                voice == null ? null : voice.fileName(),
                voice == null ? null : voice.storageKey()
        ), studentUserId);
    }

    @Transactional
    public AssignmentDto.Response savePromptAudio(UUID id, MultipartFile file, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        assertAssignment(assignment, allowed);
        FileStorageService.Stored stored = fileStorageService.save(file, "assignment-prompts");
        assignment.setPromptAudioName(stored.fileName());
        assignment.setPromptAudioKey(stored.storageKey());
        return mapToResponse(assignmentRepository.save(assignment));
    }

    @Transactional
    public AssignmentDto.Response savePromptImage(UUID id, MultipartFile file, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        assertAssignment(assignment, allowed);
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Choose an image file");
        }
        String incoming = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase();
        if (!(incoming.endsWith(".png") || incoming.endsWith(".jpg") || incoming.endsWith(".jpeg") || incoming.endsWith(".gif") || incoming.endsWith(".webp"))) {
            throw new BusinessException("Use a PNG, JPG, GIF, or WEBP image");
        }
        FileStorageService.Stored stored = fileStorageService.save(file, "assignment-images");
        assignment.setPromptImageName(stored.fileName());
        assignment.setPromptImageKey(stored.storageKey());
        return mapToResponse(assignmentRepository.save(assignment));
    }

    @Transactional(readOnly = true)
    public Download promptImage(UUID id, UUID userId, boolean student, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        if (student) {
            assertStudentAssignment(assignment, userId);
        } else {
            assertAssignment(assignment, allowed);
        }
        if (assignment.getPromptImageKey() == null || assignment.getPromptImageKey().isBlank()) {
            throw new ResourceNotFoundException("This assignment has no image");
        }
        String name = assignment.getPromptImageName() == null ? "question.png" : assignment.getPromptImageName();
        return new Download(fileStorageService.resolve(assignment.getPromptImageKey()), name);
    }

    @Transactional(readOnly = true)
    public Download promptAudio(UUID id, UUID userId, boolean student, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        if (student) {
            assertStudentAssignment(assignment, userId);
        } else {
            assertAssignment(assignment, allowed);
        }
        if (assignment.getPromptAudioKey() == null || assignment.getPromptAudioKey().isBlank()) {
            throw new ResourceNotFoundException("This assignment has no recording");
        }
        String name = assignment.getPromptAudioName() == null ? "prompt.webm" : assignment.getPromptAudioName();
        return new Download(fileStorageService.resolve(assignment.getPromptAudioKey()), name);
    }

    @Transactional(readOnly = true)
    public Download submissionAudio(UUID submissionId, UUID userId, boolean student, Set<UUID> allowed) {
        AssignmentSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));
        if (student) {
            if (submission.getStudent().getUser() == null || !submission.getStudent().getUser().getId().equals(userId)) {
                throw new BusinessException("You can play only your own recording");
            }
        } else {
            assertAssignment(submission.getAssignment(), allowed);
        }
        if (submission.getAudioKey() == null || submission.getAudioKey().isBlank()) {
            throw new ResourceNotFoundException("This submission has no recording");
        }
        String name = submission.getAudioName() == null ? "recording.webm" : submission.getAudioName();
        return new Download(fileStorageService.resolve(submission.getAudioKey()), name);
    }

    private void assertStudentAssignment(Assignment assignment, UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
        if (assignment.getBatch() == null || enrolment.isEmpty() || !assignment.getBatch().getId().equals(enrolment.get().getBatch().getId())) {
            throw new BusinessException("This assignment is not for your batch");
        }
    }

    public record Download(Path path, String fileName) {}

    @Transactional(readOnly = true)
    public Path submissionFile(UUID submissionId, UUID userId, boolean student, Set<UUID> allowed) {
        AssignmentSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));
        if (student && (submission.getStudent().getUser() == null || !submission.getStudent().getUser().getId().equals(userId))) {
            throw new BusinessException("You can download only your own submission");
        }
        if (!student) {
            assertAssignment(submission.getAssignment(), allowed);
        }
        return fileStorageService.resolve(submission.getStorageKey());
    }

    @Transactional
    public AssignmentDto.SubmissionResponse evaluateSubmission(UUID submissionId, AssignmentDto.EvaluateRequest request, UUID evaluatorUserId, Set<UUID> allowed) {
        AssignmentSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));

        if ("DRAFT".equals(submission.getStatus())) {
            throw new BusinessException("This response is still a draft");
        }
        if ("EVALUATED".equals(submission.getStatus())) {
            throw new BusinessException("This assignment has already been graded");
        }
        assertAssignment(submission.getAssignment(), allowed);
        User evaluator = evaluatorUserId != null ? userRepository.findById(evaluatorUserId).orElse(null) : null;

        submission.setMarks(request.marks());
        submission.setTeacherComments(request.teacherComments());
        submission.setEvaluatedBy(evaluator);
        submission.setEvaluatedAt(LocalDateTime.now());
        submission.setStatus("EVALUATED");

        AssignmentSubmission saved = submissionRepository.save(submission);
        if (saved.getStudent().getUser() != null) {
            notificationService.createNotification(
                    saved.getStudent().getUser().getId(),
                    "Assignment evaluated",
                    saved.getAssignment().getTitle() + " was scored " + saved.getMarks() + ".",
                    "ASSIGNMENT",
                    "ASSIGNMENT",
                    saved.getAssignment().getId()
            );
        }
        auditService.record(evaluatorUserId, "ASSIGNMENT_EVALUATED", "ASSIGNMENT", saved.getAssignment().getId(),
                saved.getStudent().getRegisterNumber() + " scored " + saved.getMarks());
        return mapSubmissionToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AssignmentDto.MineResponse> getMine(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
        if (enrolment.isEmpty()) return List.of();
        return assignmentRepository.findByBatchId(enrolment.get().getBatch().getId()).stream()
                .filter(assignment -> {
                    List<AssignmentAudience> audience = audienceRepository.findByAssignmentId(assignment.getId());
                    return audience.isEmpty() || audience.stream().anyMatch(row -> row.getStudent().getId().equals(student.getId()));
                })
                .map(assignment -> new AssignmentDto.MineResponse(
                        mapToResponse(assignment),
                        submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), student.getId())
                                .map(this::mapSubmissionToResponse)
                                .orElse(null)
                ))
                .collect(Collectors.toList());
    }

    @Transactional
    public int remindDue(Set<UUID> allowed) {
        java.time.LocalDateTime horizon = LocalDateTime.now().plusDays(2);
        int sent = 0;
        for (Assignment assignment : assignmentRepository.findAll()) {
            if (allowed != null && (assignment.getBatch() == null || !allowed.contains(assignment.getBatch().getId()))) continue;
            if (assignment.getDueAt() == null || assignment.getBatch() == null || assignment.getDueAt().isAfter(horizon)) continue;
            if (!"PUBLISHED".equals(assignment.getStatus())) continue;
            List<AssignmentAudience> audience = audienceRepository.findByAssignmentId(assignment.getId());
            for (var enrolment : enrolmentRepository.findActiveWithStudentByBatchId(assignment.getBatch().getId())) {
                if (!audience.isEmpty() && audience.stream().noneMatch(row -> row.getStudent().getId().equals(enrolment.getStudent().getId()))) continue;
                var existing = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), enrolment.getStudent().getId());
                if (existing.isPresent() && !"DRAFT".equals(existing.get().getStatus())) continue;
                notificationService.createNotification(
                        enrolment.getStudent().getUser().getId(),
                        "Assignment due soon",
                        assignment.getTitle() + " is due " + assignment.getDueAt().toLocalDate() + ".",
                        "ASSIGNMENT",
                        "ASSIGNMENT",
                        assignment.getId()
                );
                sent++;
            }
        }
        return sent;
    }

    @Transactional(readOnly = true)
    public long countPendingEvaluations(Set<UUID> allowed) {
        if (allowed == null) {
            return submissionRepository.countByStatus("SUBMITTED");
        }
        long count = 0;
        for (UUID batchId : allowed) {
            for (Assignment assignment : assignmentRepository.findByBatchId(batchId)) {
                count += submissionRepository.findByAssignmentId(assignment.getId()).stream()
                        .filter(item -> "SUBMITTED".equals(item.getStatus()))
                        .count();
            }
        }
        return count;
    }

    @Transactional(readOnly = true)
    public List<AssignmentDto.SubmissionResponse> getSubmissionsByAssignment(UUID assignmentId, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + assignmentId));
        assertAssignment(assignment, allowed);
        return submissionRepository.findByAssignmentId(assignmentId).stream()
                .map(this::mapSubmissionToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteAssignment(UUID id, Set<UUID> allowed) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        assertAssignment(assignment, allowed);
        assignment.getSubmissions().clear();
        assignmentRepository.delete(assignment);
    }

    private void assertAssignment(Assignment assignment, Set<UUID> allowed) {
        UUID batchId = assignment.getBatch() == null ? null : assignment.getBatch().getId();
        if (allowed != null && (batchId == null || !allowed.contains(batchId))) {
            throw new BusinessException("That record is outside the batches you can access");
        }
    }

    public AssignmentDto.Response mapToResponse(Assignment a) {
        int submissionCount = 0;
        int pendingGradeCount = 0;
        int evaluatedCount = 0;
        for (AssignmentSubmission submission : submissionRepository.findByAssignmentId(a.getId())) {
            submissionCount++;
            if ("EVALUATED".equals(submission.getStatus())) evaluatedCount++;
            else if (submission.getStatus() != null && !"DRAFT".equals(submission.getStatus())) pendingGradeCount++;
        }
        return new AssignmentDto.Response(
                a.getId(),
                a.getModule() != null ? a.getModule().getId() : null,
                a.getModule() != null ? a.getModule().getTitle() : null,
                a.getBatch() != null ? a.getBatch().getId() : null,
                a.getBatch() != null ? a.getBatch().getBatchName() : null,
                a.getTitle(),
                a.getDescription(),
                a.getInstructions(),
                a.getDueAt(),
                a.getAllowResubmission(),
                a.getStatus(),
                submissionCount,
                a.getCreatedAt(),
                a.getCreatedByUser() != null ? a.getCreatedByUser().getFullName() : null,
                a.getPromptAudioKey() != null && !a.getPromptAudioKey().isBlank(),
                a.getResponseType() == null ? "WRITTEN" : a.getResponseType(),
                audienceLabel(a),
                pendingGradeCount,
                evaluatedCount,
                a.getPromptImageKey() != null && !a.getPromptImageKey().isBlank()
        );
    }

    private String audienceLabel(Assignment assignment) {
        List<AssignmentAudience> rows = audienceRepository.findByAssignmentId(assignment.getId());
        if (rows.isEmpty()) {
            return assignment.getBatch() == null ? "Every student" : "Every student in " + assignment.getBatch().getBatchName();
        }
        if (rows.size() == 1) return "Only " + rows.get(0).getStudent().getUser().getFullName();
        return "Group of " + rows.size();
    }

    private String responseType(String raw) {
        if ("SPEAK".equalsIgnoreCase(raw)) return "SPEAK";
        if ("LISTEN".equalsIgnoreCase(raw)) return "LISTEN";
        return "WRITTEN";
    }

    public AssignmentDto.SubmissionResponse mapSubmissionToResponse(AssignmentSubmission s) {
        return new AssignmentDto.SubmissionResponse(
                s.getId(),
                s.getAssignment().getId(),
                s.getAssignment().getTitle(),
                s.getStudent().getId(),
                s.getStudent().getUser().getFullName(),
                s.getStudent().getRegisterNumber(),
                s.getContent(),
                s.getFileName(),
                s.getSubmittedAt(),
                s.getStatus(),
                s.getMarks(),
                s.getTeacherComments(),
                s.getEvaluatedBy() != null ? s.getEvaluatedBy().getFullName() : null,
                s.getEvaluatedAt(),
                s.getAudioName()
        );
    }
}
