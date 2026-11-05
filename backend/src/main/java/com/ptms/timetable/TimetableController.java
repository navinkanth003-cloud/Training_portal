package com.ptms.timetable;

import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/timetable")
@RequiredArgsConstructor
@Tag(name = "Timetable Management", description = "Endpoints for managing training sessions and conflict checking")
public class TimetableController {

    private final TimetableService timetableService;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get sessions with filters")
    public ResponseEntity<ApiResponse<List<TimetableDto.SessionResponse>>> getSessions(
            @RequestParam(required = false) UUID collegeId,
            @RequestParam(required = false) UUID batchId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getSessions(collegeId, batchId, fromDate, toDate)));
    }

    @GetMapping("/sessions/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get session by ID")
    public ResponseEntity<ApiResponse<TimetableDto.SessionResponse>> getSessionById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getSessionById(id)));
    }

    @PostMapping("/validate")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Check for batch, classroom, or teacher scheduling conflicts")
    public ResponseEntity<ApiResponse<TimetableDto.ConflictReport>> validateConflicts(
            @Valid @RequestBody TimetableDto.ConflictValidationRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.validateConflicts(request)));
    }

    @PostMapping("/sessions")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a scheduled training session")
    public ResponseEntity<ApiResponse<TimetableDto.SessionResponse>> createSession(
            @Valid @RequestBody TimetableDto.CreateSessionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(timetableService.createSession(request)));
    }

    @PutMapping("/sessions/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Update an existing session")
    public ResponseEntity<ApiResponse<TimetableDto.SessionResponse>> updateSession(
            @PathVariable UUID id,
            @RequestBody TimetableDto.UpdateSessionRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.updateSession(id, request)));
    }

    @GetMapping("/teacher/{teacherId}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get upcoming sessions for a teacher")
    public ResponseEntity<ApiResponse<List<TimetableDto.SessionResponse>>> getTeacherSessions(@PathVariable UUID teacherId) {
        return ResponseEntity.ok(ApiResponse.success(timetableService.getTeacherUpcomingSessions(teacherId)));
    }
}
