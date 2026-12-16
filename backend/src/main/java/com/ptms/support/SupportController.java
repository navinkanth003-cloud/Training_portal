package com.ptms.support;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/support")
@RequiredArgsConstructor
public class SupportController {

    private final SupportService supportService;
    private final TeachingScope teachingScope;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SupportService.Ticket>> create(
            @RequestBody CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                supportService.create(user.getUserId(), request.category(), request.subject(), request.message())
        ));
    }

    @GetMapping("/mine")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<SupportService.Ticket>>> mine(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(supportService.mine(user.getUserId())));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    public ResponseEntity<ApiResponse<List<SupportService.Ticket>>> all(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(supportService.all(teachingScope.requiredCollege(user))));
    }

    @PutMapping("/{id}/respond")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    public ResponseEntity<ApiResponse<SupportService.Ticket>> respond(
            @PathVariable java.util.UUID id,
            @RequestBody ReplyRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(supportService.respond(id, user.getUserId(), request.response(), request.status(), teachingScope.requiredCollege(user))));
    }

    public record CreateRequest(String category, String subject, String message) {}
    public record ReplyRequest(String response, String status) {}
}
