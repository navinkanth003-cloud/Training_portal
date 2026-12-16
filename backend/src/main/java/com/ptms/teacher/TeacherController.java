package com.ptms.teacher;

import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.ptms.auth.CustomUserDetails;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/teachers")
@RequiredArgsConstructor
@Tag(name = "Teacher Management", description = "Endpoints for managing teachers and availability")
public class TeacherController {

    private final TeacherService teacherService;
    private final TeachingScope teachingScope;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get all teachers with pagination")
    public ResponseEntity<ApiResponse<Page<TeacherDto.Response>>> getAllTeachers(
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getAllTeachers(pageable, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Get the signed-in trainer profile")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> getCurrentTeacher(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getTeacherByUserId(userDetails.getUserId())));
    }

    @GetMapping("/me/students")
    @PreAuthorize("hasRole('TEACHER')")
    @Operation(summary = "Students in batches this trainer teaches")
    public ResponseEntity<ApiResponse<List<TeacherDto.RosterStudent>>> myStudents(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.studentsForTrainer(userDetails.getUserId())));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get teacher by ID")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> getTeacherById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getTeacherById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a new teacher profile")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> createTeacher(@Valid @RequestBody TeacherDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(teacherService.createTeacher(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Update teacher profile")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> updateTeacher(
            @PathVariable UUID id,
            @RequestBody TeacherDto.UpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertOwnTeacher(user, id);
        return ResponseEntity.ok(ApiResponse.success(teacherService.updateTeacher(id, request)));
    }

    @PostMapping("/{id}/certifications")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Add a certification to a trainer profile")
    public ResponseEntity<ApiResponse<TeacherDto.CertificationView>> addCertification(
            @PathVariable UUID id,
            @RequestBody TeacherDto.CertificationInput request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(teacherService.addCertification(id, request)));
    }

    @GetMapping("/{id}/certifications/{certificationId}/file")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Open a trainer certificate file")
    public ResponseEntity<Resource> certificationFile(
            @PathVariable UUID id,
            @PathVariable UUID certificationId,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertOwnTeacher(user, id);
        TeacherDto.CertificateFile download = teacherService.certificationFile(id, certificationId);
        String safe = download.fileName() == null ? "certificate" : download.fileName().replace("\"", "");
        String lower = safe.toLowerCase();
        String type = lower.endsWith(".png") ? "image/png"
                : lower.endsWith(".jpg") || lower.endsWith(".jpeg") ? "image/jpeg"
                : lower.endsWith(".gif") ? "image/gif"
                : lower.endsWith(".webp") ? "image/webp"
                : lower.endsWith(".pdf") ? "application/pdf"
                : lower.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                : lower.endsWith(".doc") ? "application/msword"
                : "application/octet-stream";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + safe + "\"")
                .contentType(MediaType.parseMediaType(type))
                .body(new FileSystemResource(download.path()));
    }

    @PostMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Add availability slot for teacher")
    public ResponseEntity<ApiResponse<TeacherDto.AvailabilityResponse>> addAvailability(
            @PathVariable UUID id,
            @Valid @RequestBody TeacherDto.AvailabilityRequest request,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertOwnTeacher(user, id);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(teacherService.addAvailability(id, request)));
    }

    @GetMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get teacher availability slots")
    public ResponseEntity<ApiResponse<List<TeacherDto.AvailabilityResponse>>> getTeacherAvailability(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertOwnTeacher(user, id);
        return ResponseEntity.ok(ApiResponse.success(teacherService.getTeacherAvailability(id)));
    }
}
