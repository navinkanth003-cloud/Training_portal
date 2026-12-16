package com.ptms.assignment;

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
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/assignments")
@RequiredArgsConstructor
@Tag(name = "Assignment Management", description = "Endpoints for creating assignments, student submissions, and grading")
public class AssignmentController {

    private final AssignmentService assignmentService;
    private final TeachingScope teachingScope;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assignments with pagination")
    public ResponseEntity<ApiResponse<Page<AssignmentDto.Response>>> getAssignments(
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getAssignments(pageable, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Assignments for the signed-in student's batch")
    public ResponseEntity<ApiResponse<List<AssignmentDto.MineResponse>>> getMine(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getMine(userDetails.getUserId())));
    }

    @PostMapping("/remind")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Notify students whose work is due within two days")
    public ResponseEntity<ApiResponse<Integer>> remind(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.remindDue(teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/pending-count")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Count submissions waiting for evaluation")
    public ResponseEntity<ApiResponse<Long>> pendingCount(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.countPendingEvaluations(teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assignment by ID")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> getAssignmentById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getAssignmentById(id, teachingScope.allowedBatchIds(user))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Create a new assignment")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> createAssignment(
            @Valid @RequestBody AssignmentDto.CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(assignmentService.createAssignment(request, userId, teachingScope.allowedBatchIds(userDetails))));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Edit an assignment in a batch the caller can access")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> updateAssignment(
            @PathVariable UUID id,
            @RequestBody AssignmentDto.UpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.updateAssignment(id, request, teachingScope.allowedBatchIds(user))));
    }

    @PostMapping("/submit")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit assignment response")
    public ResponseEntity<ApiResponse<AssignmentDto.SubmissionResponse>> submitAssignment(
            @Valid @RequestBody AssignmentDto.SubmitRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(assignmentService.submitAssignment(request, userId)));
    }

    @PostMapping(value = "/submit-file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit an assignment with an optional file or voice recording")
    public ResponseEntity<ApiResponse<AssignmentDto.SubmissionResponse>> submitFile(
            @RequestParam UUID assignmentId,
            @RequestParam(required = false) String content,
            @RequestParam(required = false) String draft,
            @RequestParam(required = false) MultipartFile file,
            @RequestParam(required = false) MultipartFile audio,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        boolean saveAsDraft = draft != null && ("true".equalsIgnoreCase(draft.trim()) || "1".equals(draft.trim()));
        return ResponseEntity.ok(ApiResponse.success(assignmentService.submitFile(assignmentId, content, saveAsDraft, file, audio, userId)));
    }

    @PostMapping(value = "/{id}/prompt-audio", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Save a trainer voice prompt on an assignment")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> savePrompt(
            @PathVariable UUID id,
            @RequestParam MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.savePromptAudio(id, file, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/{id}/prompt-audio")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Play the trainer voice prompt on an assignment")
    public ResponseEntity<Resource> promptAudio(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssignmentService.Download download = assignmentService.promptAudio(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        return audio(download.path(), download.fileName());
    }

    @PostMapping("/{id}/prompt-image")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Save an image on an assignment")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> savePromptImage(
            @PathVariable UUID id,
            @RequestParam MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.savePromptImage(id, file, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/{id}/prompt-image")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Open the image on an assignment")
    public ResponseEntity<Resource> promptImage(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssignmentService.Download download = assignmentService.promptImage(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        return image(download.path(), download.fileName());
    }

    @GetMapping("/submissions/{id}/audio")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Play a student's voice submission")
    public ResponseEntity<Resource> submissionAudio(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        boolean student = user != null && user.getAuthorities().stream().anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        AssignmentService.Download download = assignmentService.submissionAudio(id, user != null ? user.getUserId() : null, student, teachingScope.allowedBatchIds(user));
        return audio(download.path(), download.fileName());
    }

    private ResponseEntity<Resource> audio(java.nio.file.Path path, String fileName) {
        String safe = fileName == null ? "recording.webm" : fileName.replace("\"", "");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safe + "\"")
                .contentType(MediaType.parseMediaType(assignmentServiceMedia(safe)))
                .body(new FileSystemResource(path));
    }

    private ResponseEntity<Resource> image(java.nio.file.Path path, String fileName) {
        String safe = fileName == null ? "question.png" : fileName.replace("\"", "");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safe + "\"")
                .contentType(MediaType.parseMediaType(imageMedia(safe)))
                .body(new FileSystemResource(path));
    }

    private String imageMedia(String fileName) {
        String name = fileName.toLowerCase();
        if (name.endsWith(".png")) return "image/png";
        if (name.endsWith(".gif")) return "image/gif";
        if (name.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    private String assignmentServiceMedia(String fileName) {
        String name = fileName.toLowerCase();
        if (name.endsWith(".ogg")) return "audio/ogg";
        if (name.endsWith(".mp3")) return "audio/mpeg";
        if (name.endsWith(".wav")) return "audio/wav";
        if (name.endsWith(".m4a")) return "audio/mp4";
        return "audio/webm";
    }

    @GetMapping("/submissions/{id}/file")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Download a submission file")
    public ResponseEntity<Resource> downloadSubmission(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        boolean student = userDetails != null && userDetails.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        var path = assignmentService.submissionFile(id, userDetails.getUserId(), student, teachingScope.allowedBatchIds(userDetails));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + path.getFileName() + "\"")
                .body(new FileSystemResource(path));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Delete an assignment, including old submissions and grades")
    public ResponseEntity<ApiResponse<Void>> deleteAssignment(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        assignmentService.deleteAssignment(id, teachingScope.allowedBatchIds(user));
        return ResponseEntity.ok(ApiResponse.success("Deleted", null));
    }

    @GetMapping("/{id}/submissions")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get submissions for an assignment")
    public ResponseEntity<ApiResponse<List<AssignmentDto.SubmissionResponse>>> getSubmissions(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissionsByAssignment(id, teachingScope.allowedBatchIds(user))));
    }

    @PutMapping("/submissions/{id}/evaluate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Evaluate and score a student submission")
    public ResponseEntity<ApiResponse<AssignmentDto.SubmissionResponse>> evaluateSubmission(
            @PathVariable UUID id,
            @Valid @RequestBody AssignmentDto.EvaluateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(assignmentService.evaluateSubmission(id, request, userId, teachingScope.allowedBatchIds(userDetails))));
    }
}
