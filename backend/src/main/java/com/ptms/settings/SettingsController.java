package com.ptms.settings;

import com.ptms.common.ApiResponse;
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

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SettingsService.Settings>> current() {
        return ResponseEntity.ok(ApiResponse.success(settingsService.current()));
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    public ResponseEntity<ApiResponse<SettingsService.Settings>> update(@RequestBody UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(settingsService.update(
                request.attendanceThreshold(), request.completionAttendance(), request.completionSessionPercent()
        )));
    }

    public record UpdateRequest(BigDecimal attendanceThreshold, BigDecimal completionAttendance, BigDecimal completionSessionPercent) {}
}
