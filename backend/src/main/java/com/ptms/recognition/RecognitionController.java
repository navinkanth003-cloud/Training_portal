package com.ptms.recognition;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/recognition")
@RequiredArgsConstructor
public class RecognitionController {

    private final RecognitionService recognitionService;

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<ApiResponse<RecognitionService.Mine>> mine(@AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.ok(ApiResponse.success(recognitionService.mine(user.getUserId())));
    }

    @GetMapping("/board")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    public ResponseEntity<ApiResponse<List<RecognitionService.BoardRow>>> board(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) UUID batchId
    ) {
        boolean teacher = user.getAuthorities().stream().anyMatch(authority -> "ROLE_TEACHER".equals(authority.getAuthority()));
        return ResponseEntity.ok(ApiResponse.success(recognitionService.board(user.getUserId(), teacher, batchId)));
    }
}
