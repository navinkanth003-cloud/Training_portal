package com.ptms.assessment;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/assessments")
@RequiredArgsConstructor
@Tag(name = "Assessment Management", description = "Endpoints for managing tests, evaluations, rubrics, and attempts")
public class AssessmentController {

    private final AssessmentService assessmentService;
    private final ExamAttemptService examAttemptService;
    private final TeachingScope teachingScope;

    @GetMapping("/templates")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assessment templates with pagination")
    public ResponseEntity<ApiResponse<Page<AssessmentDto.TemplateResponse>>> getTemplates(
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        return ResponseEntity.ok(ApiResponse.success(assessmentService.getTemplates(
                pageable,
                user != null ? user.getUserId() : null,
                student,
                teachingScope.allowedBatchIds(user)
        )));
    }

    @GetMapping("/templates/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assessment template by ID with criteria and questions")
    public ResponseEntity<ApiResponse<AssessmentDto.TemplateResponse>> getTemplateById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        return ResponseEntity.ok(ApiResponse.success(assessmentService.getTemplateById(
                id,
                user != null ? user.getUserId() : null,
                student,
                teachingScope.allowedBatchIds(user)
        )));
    }

    @PostMapping("/templates")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Create an assessment template")
    public ResponseEntity<ApiResponse<AssessmentDto.TemplateResponse>> createTemplate(
            @Valid @RequestBody AssessmentDto.CreateTemplateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                assessmentService.createTemplate(request, userId, teachingScope.allowedBatchIds(userDetails))
        ));
    }

    @PostMapping("/templates/{id}/criteria")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Add a scoring criterion to an assessment")
    public ResponseEntity<ApiResponse<AssessmentDto.CriteriaResponse>> addCriterion(
            @PathVariable UUID id,
            @Valid @RequestBody AssessmentDto.CreateCriterionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(assessmentService.addCriterion(id, request)));
    }

    @PostMapping(value = "/templates/{id}/prompt-audio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Save a trainer voice prompt on an assessment")
    public ResponseEntity<ApiResponse<AssessmentDto.TemplateResponse>> savePrompt(
            @PathVariable UUID id,
            @RequestParam MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assessmentService.saveTemplatePrompt(id, file, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/templates/{id}/prompt-audio")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Play the trainer voice prompt on an assessment")
    public ResponseEntity<Resource> templatePrompt(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssessmentService.Download download = assessmentService.templatePrompt(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        String safe = download.fileName() == null ? "prompt.webm" : download.fileName().replace("\"", "");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safe + "\"")
                .contentType(MediaType.parseMediaType(mediaType(safe)))
                .body(new FileSystemResource(download.path()));
    }

    private String mediaType(String fileName) {
        String name = fileName.toLowerCase();
        if (name.endsWith(".ogg")) return "audio/ogg";
        if (name.endsWith(".mp3")) return "audio/mpeg";
        if (name.endsWith(".wav")) return "audio/wav";
        if (name.endsWith(".m4a")) return "audio/mp4";
        return "audio/webm";
    }

    @PostMapping("/questions/{id}/image")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Save the image for an image question")
    public ResponseEntity<ApiResponse<Void>> saveQuestionImage(
            @PathVariable UUID id,
            @RequestParam MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        assessmentService.saveQuestionImage(id, file, teachingScope.allowedBatchIds(user));
        return ResponseEntity.ok(ApiResponse.success("Saved", null));
    }

    @GetMapping("/questions/{id}/image")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Open the image on a question")
    public ResponseEntity<Resource> questionImage(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssessmentService.Download download = assessmentService.questionImage(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        String safe = download.fileName() == null ? "question.png" : download.fileName().replace("\"", "");
        String type = safe.toLowerCase().endsWith(".png") ? "image/png" : safe.toLowerCase().endsWith(".gif") ? "image/gif" : safe.toLowerCase().endsWith(".webp") ? "image/webp" : "image/jpeg";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safe + "\"")
                .contentType(MediaType.parseMediaType(type))
                .body(new FileSystemResource(download.path()));
    }

    @GetMapping("/questions/{id}/audio")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Play the audio on a listening question")
    public ResponseEntity<Resource> questionAudio(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssessmentService.Download download = assessmentService.questionAudio(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        String safe = download.fileName() == null ? "question.mp3" : download.fileName().replace("\"", "");
        String lower = safe.toLowerCase();
        String type = lower.endsWith(".wav") ? "audio/wav" : lower.endsWith(".ogg") ? "audio/ogg" : lower.endsWith(".m4a") ? "audio/mp4" : lower.endsWith(".webm") ? "audio/webm" : "audio/mpeg";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safe + "\"")
                .contentType(MediaType.parseMediaType(type))
                .body(new FileSystemResource(download.path()));
    }

    @PostMapping("/templates/{id}/questions")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Add a question to an assessment")
    public ResponseEntity<ApiResponse<AssessmentDto.QuestionResponse>> addQuestion(
            @PathVariable UUID id,
            @Valid @RequestBody AssessmentDto.CreateQuestionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(assessmentService.addQuestion(id, request)));
    }

    @DeleteMapping("/templates/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Delete an assessment, including old submissions and grades")
    public ResponseEntity<ApiResponse<Void>> deleteTemplate(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        assessmentService.deleteTemplate(id, teachingScope.allowedBatchIds(user));
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }

    @GetMapping("/templates/{id}/attempts")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Submitted attempts for an assessment, limited to the caller's batches")
    public ResponseEntity<ApiResponse<List<AssessmentDto.AttemptReview>>> getTemplateAttempts(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assessmentService.getTemplateAttempts(id, teachingScope.allowedBatchIds(user))));
    }

    @PutMapping("/attempts/{id}/grade")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Save a grade for a submitted assessment")
    public ResponseEntity<ApiResponse<AssessmentDto.AttemptResponse>> gradeAttempt(
            @PathVariable UUID id,
            @Valid @RequestBody AssessmentDto.GradeAttemptRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        UUID userId = user != null ? user.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(assessmentService.gradeAttempt(id, request, userId, teachingScope.allowedBatchIds(user))));
    }

    @PostMapping("/attempts/start")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Start or resume an exam attempt")
    public ResponseEntity<ApiResponse<AssessmentDto.ExamPaper>> startAttempt(
            @RequestParam UUID templateId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(examAttemptService.start(templateId, user.getUserId())));
    }

    @PutMapping("/attempts/{id}/answer")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Autosave one answer")
    public ResponseEntity<ApiResponse<AssessmentDto.ExamPaper>> saveAnswer(
            @PathVariable UUID id,
            @RequestBody AssessmentDto.SaveAnswerRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(examAttemptService.saveAnswer(id, request, user.getUserId())));
    }

    @PostMapping(value = "/attempts/{id}/file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Autosave a file or audio answer")
    public ResponseEntity<ApiResponse<AssessmentDto.ExamPaper>> saveFile(
            @PathVariable UUID id,
            @RequestParam UUID questionId,
            @RequestParam MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(examAttemptService.saveFile(id, questionId, file, user.getUserId())));
    }

    @PostMapping("/attempts/{id}/submit")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit an in-progress attempt")
    public ResponseEntity<ApiResponse<AssessmentDto.AttemptResponse>> submitStarted(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(examAttemptService.submit(id, user.getUserId(), "SUBMIT")));
    }

    @PostMapping("/attempts/{id}/focus")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Record a focus change during an exam")
    public ResponseEntity<ApiResponse<AssessmentDto.FocusResult>> focus(
            @PathVariable UUID id,
            @RequestBody AssessmentDto.FocusRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(examAttemptService.focus(id, request.eventType(), user.getUserId())));
    }

    @GetMapping("/attempts/{id}/result")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "The signed-in student's result, including correct choices once the score is visible")
    public ResponseEntity<ApiResponse<AssessmentDto.AttemptResult>> attemptResult(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assessmentService.studentResult(id, user.getUserId())));
    }

    @GetMapping("/attempts/mine")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Assessment attempts by the signed-in student")
    public ResponseEntity<ApiResponse<List<AssessmentDto.AttemptResponse>>> getMyAttempts(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(assessmentService.getMyAttempts(userDetails.getUserId())));
    }

    @PostMapping("/attempts")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit student answers for an assessment")
    public ResponseEntity<ApiResponse<AssessmentDto.AttemptResponse>> submitAttempt(
            @Valid @RequestBody AssessmentDto.SubmitAttemptRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(assessmentService.submitAttempt(request, userId)));
    }

    @PostMapping(value = "/attempts/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit an assessment with written answers, choices, and optional files")
    public ResponseEntity<ApiResponse<AssessmentDto.AttemptResponse>> submitUpload(
            @RequestParam UUID templateId,
            @RequestParam(required = false) String response,
            @RequestParam(required = false) List<UUID> questionIds,
            @RequestParam(required = false) List<String> answerTexts,
            @RequestParam(required = false) List<UUID> fileQuestionIds,
            @RequestParam(required = false) List<MultipartFile> files,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(assessmentService.submitUpload(
                templateId, response, questionIds, answerTexts, fileQuestionIds, files, userId
        )));
    }

    @GetMapping("/answers/{id}/file")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Download a file attached to an assessment answer")
    public ResponseEntity<Resource> downloadAnswer(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssessmentService.Download download = assessmentService.answerFile(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        String safe = download.fileName() == null ? "answer" : download.fileName().replace("\"", "");
        boolean audio = safe.toLowerCase().matches(".*\\.(webm|ogg|mp3|wav|m4a)");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, (audio ? "inline" : "attachment") + "; filename=\"" + safe + "\"")
                .contentType(audio ? MediaType.parseMediaType(mediaType(safe)) : MediaType.APPLICATION_OCTET_STREAM)
                .body(new FileSystemResource(download.path()));
    }

    @PostMapping("/evaluate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Submit a teacher evaluation for a student criterion (speaking, presentation, etc.)")
    public ResponseEntity<ApiResponse<Void>> evaluateStudent(
            @Valid @RequestBody AssessmentDto.EvaluateStudentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        assessmentService.evaluateStudent(request, userId, teachingScope.allowedBatchIds(userDetails));
        return ResponseEntity.ok(ApiResponse.success("Evaluation saved successfully", null));
    }
}
