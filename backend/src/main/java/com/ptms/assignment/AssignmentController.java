package com.ptms.assignment;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assignments with pagination")
    public ResponseEntity<ApiResponse<Page<AssignmentDto.Response>>> getAssignments(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getAssignments(pageable)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assignment by ID")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> getAssignmentById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getAssignmentById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'TEACHER')")
    @Operation(summary = "Create a new assignment")
    public ResponseEntity<ApiResponse<AssignmentDto.Response>> createAssignment(
            @Valid @RequestBody AssignmentDto.CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(assignmentService.createAssignment(request, userId)));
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

    @GetMapping("/{id}/submissions")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get submissions for an assignment")
    public ResponseEntity<ApiResponse<List<AssignmentDto.SubmissionResponse>>> getSubmissions(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissionsByAssignment(id)));
    }

    @PutMapping("/submissions/{id}/evaluate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'TEACHER')")
    @Operation(summary = "Evaluate and score a student submission")
    public ResponseEntity<ApiResponse<AssignmentDto.SubmissionResponse>> evaluateSubmission(
            @PathVariable UUID id,
            @Valid @RequestBody AssignmentDto.EvaluateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(assignmentService.evaluateSubmission(id, request, userId)));
    }
}
