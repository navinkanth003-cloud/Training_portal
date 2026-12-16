package com.ptms.settings;

import com.ptms.audit.AuditService;
import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/settings")
@RequiredArgsConstructor
public class SettingsController {

    private final SettingsService settingsService;
    private final AuditService auditService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SettingsService.Settings>> current() {
        return ResponseEntity.ok(ApiResponse.success(settingsService.current()));
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    public ResponseEntity<ApiResponse<SettingsService.Settings>> update(
            @RequestBody UpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        SettingsService.Settings saved = settingsService.update(
                request.attendanceThreshold(), request.completionAttendance(), request.completionSessionPercent()
        );
        auditService.record(
                user != null ? user.getUserId() : null,
                "SETTINGS_UPDATED",
                "PORTAL_SETTINGS",
                null,
                "Defaulter attendance " + saved.attendanceThreshold()
                        + ", certificate attendance " + saved.completionAttendance()
                        + ", session completion " + saved.completionSessionPercent()
        );
        return ResponseEntity.ok(ApiResponse.success(saved));
    }

    public record UpdateRequest(BigDecimal attendanceThreshold, BigDecimal completionAttendance, BigDecimal completionSessionPercent) {}
}
