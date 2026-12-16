package com.ptms.report;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Tag(name = "Analytics & Reports", description = "Endpoints for generating programme, batch, and attendance reports")
public class ReportController {

    private final ReportService reportService;
    private final TeachingScope teachingScope;

    @GetMapping("/attendance")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get aggregated attendance report")
    public ResponseEntity<ApiResponse<ReportDto.AttendanceReport>> getAttendanceReport(
            @RequestParam(required = false) UUID collegeId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getAttendanceReport(collegeId, teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/defaulters")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Students below the attendance threshold")
    public ResponseEntity<ApiResponse<List<ReportDto.Defaulter>>> defaulters(
            @RequestParam(required = false) Double threshold,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.defaulters(threshold, teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/follow-up")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Students below the attendance threshold or with overdue work")
    public ResponseEntity<ApiResponse<List<ReportDto.FollowUp>>> followUps(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.followUps(teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/comparison")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Average pre-training and post-training scores")
    public ResponseEntity<ApiResponse<ReportDto.ScoreComparison>> comparison(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.comparison(teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/performance")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Batch and trainer delivery figures")
    public ResponseEntity<ApiResponse<ReportDto.PerformanceBundle>> performance(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        var allowed = teachingScope.allowedBatchIds(user);
        var scope = window(from, to, batchId);
        return ResponseEntity.ok(ApiResponse.success(new ReportDto.PerformanceBundle(
                reportService.batchPerformance(allowed, scope), reportService.trainerPerformance(allowed, scope))));
    }

    @GetMapping("/assignments")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Assignment submission and evaluation counts")
    public ResponseEntity<ApiResponse<ReportDto.AssignmentReport>> assignments(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.assignmentReport(teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/assessments")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Assessment attempt and grading summary")
    public ResponseEntity<ApiResponse<ReportDto.AssessmentReport>> assessments(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.assessments(teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/assessments/{id}/results")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Student results for one assessment")
    public ResponseEntity<ApiResponse<List<ReportDto.AssessmentResult>>> assessmentResults(
            @PathVariable UUID id,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.assessmentResults(id, teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/hours")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Hours each student has spent in class and on assessments")
    public ResponseEntity<ApiResponse<ReportDto.HoursReport>> hours(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.studentHours(teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    @GetMapping("/programmes/{id}/progress")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get programme completion and progress analytics")
    public ResponseEntity<ApiResponse<ReportDto.ProgrammeProgressReport>> getProgrammeProgress(
            @PathVariable UUID id,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID batchId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getProgrammeProgress(id, teachingScope.allowedBatchIds(user), window(from, to, batchId))));
    }

    private ReportService.Window window(LocalDate from, LocalDate to, UUID batchId) {
        return new ReportService.Window(from, to, batchId);
    }
}
