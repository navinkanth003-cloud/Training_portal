package com.ptms.batch;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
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
@RequestMapping("/api/v1/batches")
@RequiredArgsConstructor
@Tag(name = "Batch Management", description = "Endpoints for managing batches, auto-generation, student allocation, and transfers")
public class BatchController {

    private final BatchService batchService;
    private final TeachingScope teachingScope;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get batches with optional programme filter")
    public ResponseEntity<ApiResponse<Page<BatchDto.Response>>> getBatches(
            @RequestParam(required = false) UUID programmeId,
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(batchService.getBatches(programmeId, pageable, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get batch by ID")
    public ResponseEntity<ApiResponse<BatchDto.Response>> getBatchById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(batchService.getBatchById(id, teachingScope.allowedBatchIds(user))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a single batch manually")
    public ResponseEntity<ApiResponse<BatchDto.Response>> createBatch(@Valid @RequestBody BatchDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(batchService.createBatch(request)));
    }

    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Auto-generate batches (e.g. 10 batches of 40 students)")
    public ResponseEntity<ApiResponse<List<BatchDto.Response>>> generateBatches(@Valid @RequestBody BatchDto.GenerateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(batchService.generateBatches(request)));
    }

    @PostMapping("/allocate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Allocate students to a batch")
    public ResponseEntity<ApiResponse<String>> allocateStudents(@Valid @RequestBody BatchDto.AllocateRequest request) {
        int allocated = batchService.allocateStudents(request);
        return ResponseEntity.ok(ApiResponse.success("Successfully allocated " + allocated + " students to batch", null));
    }

    @PostMapping("/transfer")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Transfer a student to a different batch with reason")
    public ResponseEntity<ApiResponse<Void>> transferStudent(
            @Valid @RequestBody BatchDto.TransferRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID changedBy = userDetails != null ? userDetails.getUserId() : null;
        batchService.transferStudent(request, changedBy);
        return ResponseEntity.ok(ApiResponse.success("Student transferred successfully", null));
    }

    @GetMapping("/{id}/students")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get active students enrolled in a batch")
    public ResponseEntity<ApiResponse<List<BatchDto.EnrolmentResponse>>> getBatchStudents(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(batchService.getBatchStudents(id, teachingScope.allowedBatchIds(user))));
    }
}
