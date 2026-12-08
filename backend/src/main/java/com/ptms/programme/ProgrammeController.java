package com.ptms.programme;

import com.ptms.common.ApiResponse;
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

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get programmes with optional college filter")
    public ResponseEntity<ApiResponse<Page<ProgrammeDto.Response>>> getProgrammes(
            @RequestParam(required = false) UUID collegeId,
            Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(programmeService.getProgrammes(collegeId, pageable)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get programme by ID")
    public ResponseEntity<ApiResponse<ProgrammeDto.Response>> getProgrammeById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(programmeService.getProgrammeById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a new programme")
    public ResponseEntity<ApiResponse<ProgrammeDto.Response>> createProgramme(@Valid @RequestBody ProgrammeDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(programmeService.createProgramme(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Update an existing programme")
    public ResponseEntity<ApiResponse<ProgrammeDto.Response>> updateProgramme(@PathVariable UUID id, @RequestBody ProgrammeDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(programmeService.updateProgramme(id, request)));
    }
}
