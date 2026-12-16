package com.ptms.attendance;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/attendance")
@RequiredArgsConstructor
@Tag(name = "Attendance Management", description = "Endpoints for marking session attendance, summaries, and corrections")
public class AttendanceController {

    private final AttendanceService attendanceService;
    private final TeachingScope teachingScope;

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Attendance history for the signed-in student")
    public ResponseEntity<ApiResponse<AttendanceDto.MyAttendance>> getMine(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getMine(userDetails.getUserId())));
    }

    @GetMapping("/sessions/{sessionId}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get attendance records for a session")
    public ResponseEntity<ApiResponse<List<AttendanceDto.RecordResponse>>> getSessionAttendance(@PathVariable UUID sessionId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getSessionAttendance(sessionId)));
    }

    @PostMapping("/sessions")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Mark attendance for students in a session")
    public ResponseEntity<ApiResponse<List<AttendanceDto.RecordResponse>>> markSessionAttendance(
            @Valid @RequestBody AttendanceDto.MarkSessionRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(attendanceService.markSessionAttendance(request, userId)));
    }

    @PostMapping("/corrections")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Request an attendance correction")
    public ResponseEntity<ApiResponse<AttendanceDto.CorrectionResponse>> requestCorrection(
            @Valid @RequestBody AttendanceDto.CorrectionRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        boolean student = userDetails != null && userDetails.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_STUDENT".equals(authority.getAuthority()));
        if (student && userId != null) {
            attendanceService.assertStudentOwns(request.attendanceId(), userId);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(attendanceService.requestCorrection(request, userId)));
    }

    @PutMapping("/corrections/{id}/review")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Approve or reject an attendance correction request")
    public ResponseEntity<ApiResponse<AttendanceDto.CorrectionResponse>> reviewCorrection(
            @PathVariable UUID id,
            @RequestParam boolean approve,
            @RequestParam(required = false) String decisionNote,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(attendanceService.approveCorrection(id, approve, decisionNote, userId, teachingScope.allowedBatchIds(userDetails))));
    }

    @GetMapping("/corrections/pending")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get pending attendance correction requests")
    public ResponseEntity<ApiResponse<List<AttendanceDto.CorrectionResponse>>> getPendingCorrections(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getPendingCorrections(teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/students/{studentId}/summary")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get student attendance percentage and summary")
    public ResponseEntity<ApiResponse<AttendanceDto.StudentSummary>> getStudentSummary(@PathVariable UUID studentId) {
        return ResponseEntity.ok(ApiResponse.success(attendanceService.getStudentAttendanceSummary(studentId)));
    }
}
