package com.ptms.curriculum;

import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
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

    @PostMapping("/programmes/{programmeId}/versions")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Create a draft curriculum version when the programme does not have one")
    public ResponseEntity<ApiResponse<CurriculumDto.VersionResponse>> ensureVersion(@PathVariable UUID programmeId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(curriculumService.ensureDraft(programmeId)));
    }

    @PostMapping("/versions/{versionId}/modules")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Add a curriculum module to a version")
    public ResponseEntity<ApiResponse<CurriculumDto.ModuleResponse>> addModule(
            @PathVariable UUID versionId,
            @Valid @RequestBody CurriculumDto.CreateModuleRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(curriculumService.addModule(versionId, request)));
    }

    @PutMapping("/modules/{moduleId}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Edit a curriculum day")
    public ResponseEntity<ApiResponse<CurriculumDto.ModuleResponse>> updateModule(
            @PathVariable UUID moduleId,
            @Valid @RequestBody CurriculumDto.CreateModuleRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(curriculumService.updateModule(moduleId, request)));
    }

    @DeleteMapping("/modules/{moduleId}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Delete a curriculum day that is not yet on the timetable")
    public ResponseEntity<ApiResponse<Void>> deleteModule(@PathVariable UUID moduleId) {
        curriculumService.deleteModule(moduleId);
        return ResponseEntity.ok(ApiResponse.success("Curriculum day removed", null));
    }

    @PostMapping(value = "/modules/{moduleId}/materials", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Upload a note, worksheet, or slide for a curriculum day")
    public ResponseEntity<ApiResponse<CurriculumDto.MaterialResponse>> addMaterial(
            @PathVariable UUID moduleId,
            @RequestParam(required = false) String title,
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(curriculumService.addMaterial(moduleId, title, file)));
    }

    @PostMapping("/modules/{moduleId}/links")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Attach a reference link to a curriculum day")
    public ResponseEntity<ApiResponse<CurriculumDto.MaterialResponse>> addLink(
            @PathVariable UUID moduleId,
            @RequestParam String title,
            @RequestParam String url
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(curriculumService.addLink(moduleId, title, url)));
    }

    @GetMapping("/materials/{id}/file")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "Download a curriculum file")
    public ResponseEntity<Resource> downloadMaterial(@PathVariable UUID id) {
        var path = curriculumService.materialFile(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + path.getFileName() + "\"")
                .body(new FileSystemResource(path));
    }

    @PostMapping("/versions/{versionId}/publish")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Publish a curriculum version")
    public ResponseEntity<ApiResponse<CurriculumDto.VersionResponse>> publishCurriculum(@PathVariable UUID versionId) {
        return ResponseEntity.ok(ApiResponse.success(curriculumService.publishCurriculum(versionId)));
    }
}
