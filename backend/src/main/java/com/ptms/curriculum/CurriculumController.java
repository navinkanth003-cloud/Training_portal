package com.ptms.curriculum;

import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/curriculum")
@RequiredArgsConstructor
@Tag(name = "Curriculum Management", description = "Endpoints for managing curriculum modules and materials")
public class CurriculumController {

    private final CurriculumService curriculumService;

    @GetMapping("/programmes/{programmeId}/modules")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get curriculum modules for a programme")
    public ResponseEntity<ApiResponse<List<CurriculumDto.ModuleResponse>>> getModulesByProgramme(@PathVariable UUID programmeId) {
        return ResponseEntity.ok(ApiResponse.success(curriculumService.getModulesByProgramme(programmeId)));
    }

    @GetMapping("/modules/{moduleId}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Get single curriculum module with topics and activities")
    public ResponseEntity<ApiResponse<CurriculumDto.ModuleResponse>> getModuleById(@PathVariable UUID moduleId) {
        return ResponseEntity.ok(ApiResponse.success(curriculumService.getModuleById(moduleId)));
    }

    @PostMapping("/versions/{versionId}/modules")
    @PreAuthorize("hasRole('VENDOR_ADMIN')")
    @Operation(summary = "Add a curriculum module to a version")
    public ResponseEntity<ApiResponse<CurriculumDto.ModuleResponse>> addModule(
            @PathVariable UUID versionId,
            @Valid @RequestBody CurriculumDto.CreateModuleRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(curriculumService.addModule(versionId, request)));
    }

    @PostMapping("/versions/{versionId}/publish")
    @PreAuthorize("hasRole('VENDOR_ADMIN')")
    @Operation(summary = "Publish a curriculum version")
    public ResponseEntity<ApiResponse<CurriculumDto.VersionResponse>> publishCurriculum(@PathVariable UUID versionId) {
        return ResponseEntity.ok(ApiResponse.success(curriculumService.publishCurriculum(versionId)));
    }
}
