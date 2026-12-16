package com.ptms.certificate;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/certificates")
@RequiredArgsConstructor
public class CertificateController {

    private final CertificateService certificateService;
    private final TeachingScope teachingScope;

    @GetMapping("/eligibility")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    public ResponseEntity<ApiResponse<CertificateService.Eligibility>> eligibility(
            @RequestParam UUID studentId,
            @RequestParam UUID programmeId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(certificateService.check(studentId, programmeId, teachingScope.requiredCollege(user))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    public ResponseEntity<ApiResponse<CertificateService.CertificateView>> issue(
            @RequestBody IssueRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(certificateService.issue(request.studentId(), request.programmeId(), user.getUserId(), teachingScope.requiredCollege(user))));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<List<CertificateService.CertificateView>>> mine(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(certificateService.mine(user.getUserId())));
    }

    @GetMapping("/verify/{code}")
    public ResponseEntity<ApiResponse<CertificateService.CertificateView>> verify(@PathVariable String code) {
        return ResponseEntity.ok(ApiResponse.success(certificateService.verify(code)));
    }

    public record IssueRequest(UUID studentId, UUID programmeId) {}
}
