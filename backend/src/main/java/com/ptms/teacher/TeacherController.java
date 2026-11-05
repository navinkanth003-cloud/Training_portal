package com.ptms.teacher;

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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/teachers")
@RequiredArgsConstructor
@Tag(name = "Teacher Management", description = "Endpoints for managing teachers and availability")
public class TeacherController {

    private final TeacherService teacherService;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get all teachers with pagination")
    public ResponseEntity<ApiResponse<Page<TeacherDto.Response>>> getAllTeachers(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getAllTeachers(pageable)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN') or #id == authentication.principal.userId")
    @Operation(summary = "Get teacher by ID")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> getTeacherById(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getTeacherById(id)));
    }

    @PostMapping
    @PreAuthorize("hasRole('VENDOR_ADMIN')")
    @Operation(summary = "Create a new teacher profile")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> createTeacher(@Valid @RequestBody TeacherDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(teacherService.createTeacher(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'TEACHER')")
    @Operation(summary = "Update teacher profile")
    public ResponseEntity<ApiResponse<TeacherDto.Response>> updateTeacher(@PathVariable UUID id, @RequestBody TeacherDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.updateTeacher(id, request)));
    }

    @PostMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'TEACHER')")
    @Operation(summary = "Add availability slot for teacher")
    public ResponseEntity<ApiResponse<TeacherDto.AvailabilityResponse>> addAvailability(
            @PathVariable UUID id,
            @Valid @RequestBody TeacherDto.AvailabilityRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(teacherService.addAvailability(id, request)));
    }

    @GetMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get teacher availability slots")
    public ResponseEntity<ApiResponse<List<TeacherDto.AvailabilityResponse>>> getTeacherAvailability(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getTeacherAvailability(id)));
    }
}
