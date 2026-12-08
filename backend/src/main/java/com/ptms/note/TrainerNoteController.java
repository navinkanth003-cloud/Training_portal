package com.ptms.note;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/students/{studentId}/notes")
@RequiredArgsConstructor
public class TrainerNoteController {

    private final TrainerNoteService noteService;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    public ResponseEntity<ApiResponse<List<TrainerNoteService.NoteView>>> list(
            @PathVariable UUID studentId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(noteService.list(studentId, user.getUserId(), isTeacher(user))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    public ResponseEntity<ApiResponse<TrainerNoteService.NoteView>> add(
            @PathVariable UUID studentId,
            @RequestBody NoteRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(noteService.add(studentId, request.body(), user.getUserId(), isTeacher(user))));
    }

    private boolean isTeacher(CustomUserDetails user) {
        return user.getAuthorities().stream().anyMatch(authority -> "ROLE_TEACHER".equals(authority.getAuthority()));
    }

    public record NoteRequest(String body) {}
}
