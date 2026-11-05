package com.ptms.report;

import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Tag(name = "Analytics & Reports", description = "Endpoints for generating programme, batch, and attendance reports")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/attendance")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get aggregated attendance report")
    public ResponseEntity<ApiResponse<ReportDto.AttendanceReport>> getAttendanceReport(
            @RequestParam(required = false) UUID collegeId
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getAttendanceReport(collegeId)));
    }

    @GetMapping("/programmes/{id}/progress")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get programme completion and progress analytics")
    public ResponseEntity<ApiResponse<ReportDto.ProgrammeProgressReport>> getProgrammeProgress(
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(ApiResponse.success(reportService.getProgrammeProgress(id)));
    }
}
