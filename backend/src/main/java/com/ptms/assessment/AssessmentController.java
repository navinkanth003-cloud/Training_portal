package com.ptms.assessment;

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

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/assessments")
@RequiredArgsConstructor
@Tag(name = "Assessment Management", description = "Endpoints for managing tests, evaluations, rubrics, and attempts")
public class AssessmentController {

    private final AssessmentService assessmentService;

    @GetMapping("/templates")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assessment templates with pagination")
    public ResponseEntity<ApiResponse<Page<AssessmentDto.TemplateResponse>>> getTemplates(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(assessmentService.getTemplates(pageable)));
    }

    @GetMapping("/templates/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get assessment template by ID with criteria and questions")
    public ResponseEntity<ApiResponse<AssessmentDto.TemplateResponse>> getTemplateById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(assessmentService.getTemplateById(id)));
    }

    @PostMapping("/templates")
    @PreAuthorize("hasRole('VENDOR_ADMIN')")
    @Operation(summary = "Create an assessment template")
    public ResponseEntity<ApiResponse<AssessmentDto.TemplateResponse>> createTemplate(
            @Valid @RequestBody AssessmentDto.CreateTemplateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(assessmentService.createTemplate(request, userId)));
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

    @PostMapping("/evaluate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'TEACHER')")
    @Operation(summary = "Submit a teacher evaluation for a student criterion (speaking, presentation, etc.)")
    public ResponseEntity<ApiResponse<Void>> evaluateStudent(
            @Valid @RequestBody AssessmentDto.EvaluateStudentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        assessmentService.evaluateStudent(request, userId);
        return ResponseEntity.ok(ApiResponse.success("Evaluation saved successfully", null));
    }
}
