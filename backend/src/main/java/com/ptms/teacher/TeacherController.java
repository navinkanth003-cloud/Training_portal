package com.ptms.teacher;

import com.ptms.common.ApiResponse;
import com.ptms.common.TeachingScope;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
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
    public ResponseEntity<ApiResponse<Page<TeacherDto.Response>>> getAllTeachers(Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(teacherService.getAllTeachers(pageable)));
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
