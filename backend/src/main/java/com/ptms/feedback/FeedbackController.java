package com.ptms.feedback;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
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
@RequestMapping("/api/v1/feedback")
@RequiredArgsConstructor
@Tag(name = "Feedback Management", description = "Endpoints for submitting and viewing session ratings & feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;

    @PostMapping
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Submit anonymous or named feedback for a session")
    public ResponseEntity<ApiResponse<FeedbackDto.Response>> submitFeedback(
            @Valid @RequestBody FeedbackDto.SubmitRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UUID userId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(feedbackService.submitFeedback(request, userId)));
    }

    @GetMapping("/sessions/{sessionId}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get feedback reviews for a session")
    public ResponseEntity<ApiResponse<List<FeedbackDto.Response>>> getSessionFeedback(@PathVariable UUID sessionId) {
        return ResponseEntity.ok(ApiResponse.success(feedbackService.getSessionFeedback(sessionId)));
    }
}
