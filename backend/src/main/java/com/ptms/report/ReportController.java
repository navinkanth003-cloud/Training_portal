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
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getAttendanceReport(collegeId, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/defaulters")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Students below the attendance threshold")
    public ResponseEntity<ApiResponse<List<ReportDto.Defaulter>>> defaulters(
            @RequestParam(required = false) Double threshold,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.defaulters(threshold, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/follow-up")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Students below the attendance threshold or with overdue work")
    public ResponseEntity<ApiResponse<List<ReportDto.FollowUp>>> followUps(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(reportService.followUps(teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/comparison")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Average pre-training and post-training scores")
    public ResponseEntity<ApiResponse<ReportDto.ScoreComparison>> comparison(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(reportService.comparison(teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/performance")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Batch and trainer delivery figures")
    public ResponseEntity<ApiResponse<ReportDto.PerformanceBundle>> performance(@AuthenticationPrincipal CustomUserDetails user) {
        var allowed = teachingScope.allowedBatchIds(user);
        return ResponseEntity.ok(ApiResponse.success(new ReportDto.PerformanceBundle(
                reportService.batchPerformance(allowed), reportService.trainerPerformance(allowed))));
    }

    @GetMapping("/assignments")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Assignment submission and evaluation counts")
    public ResponseEntity<ApiResponse<ReportDto.AssignmentReport>> assignments(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(reportService.assignmentReport(teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/programmes/{id}/progress")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get programme completion and progress analytics")
    public ResponseEntity<ApiResponse<ReportDto.ProgrammeProgressReport>> getProgrammeProgress(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getProgrammeProgress(id, teachingScope.allowedBatchIds(user))));
    }
}
