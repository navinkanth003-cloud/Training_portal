package com.ptms.programme;

import com.ptms.auth.CustomUserDetails;
import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/programmes")
@RequiredArgsConstructor
@Tag(name = "Programme Management", description = "Endpoints for managing training programmes")
public class ProgrammeController {

    private final ProgrammeService programmeService;
    private final TeachingScope teachingScope;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get programmes with optional college filter")
    public ResponseEntity<ApiResponse<Page<ProgrammeDto.Response>>> getProgrammes(
            @RequestParam(required = false) UUID collegeId,
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        UUID limit = teachingScope.requiredCollege(user);
        return ResponseEntity.ok(ApiResponse.success(programmeService.getProgrammes(limit != null ? limit : collegeId, pageable)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get programme by ID")
    public ResponseEntity<ApiResponse<ProgrammeDto.Response>> getProgrammeById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        ProgrammeDto.Response programme = programmeService.getProgrammeById(id);
        teachingScope.assertSameCollege(user, programme.collegeId());
        return ResponseEntity.ok(ApiResponse.success(programme));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a new programme")
    public ResponseEntity<ApiResponse<ProgrammeDto.Response>> createProgramme(
            @Valid @RequestBody ProgrammeDto.CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertSameCollege(user, request.collegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(programmeService.createProgramme(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Update an existing programme")
    public ResponseEntity<ApiResponse<ProgrammeDto.Response>> updateProgramme(
            @PathVariable UUID id,
            @RequestBody ProgrammeDto.UpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertSameCollege(user, programmeService.getProgrammeById(id).collegeId());
        return ResponseEntity.ok(ApiResponse.success(programmeService.updateProgramme(id, request)));
    }
}
