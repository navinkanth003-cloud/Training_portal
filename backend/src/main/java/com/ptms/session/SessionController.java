package com.ptms.session;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/sessions")
@RequiredArgsConstructor
@Tag(name = "Session Execution", description = "Endpoints for starting, tracking, and completing training sessions")
public class SessionController {

    private final SessionService sessionService;

    @PostMapping("/{id}/start")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Start a scheduled session")
    public ResponseEntity<ApiResponse<Void>> startSession(@PathVariable UUID id) {
        sessionService.startSession(id);
        return ResponseEntity.ok(ApiResponse.success("Session marked as IN_PROGRESS", null));
    }

    @PostMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Complete session with activities conducted, topics covered, and notes")
    public ResponseEntity<ApiResponse<SessionDto.CompletionResponse>> completeSession(
            @PathVariable UUID id,
            @RequestBody SessionDto.CompletionRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success(sessionService.completeSession(id, request, userId)));
    }

    @GetMapping("/{id}/completion")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get completion report for a session")
    public ResponseEntity<ApiResponse<SessionDto.CompletionResponse>> getCompletionRecord(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(sessionService.getCompletionRecord(id)));
    }
}
