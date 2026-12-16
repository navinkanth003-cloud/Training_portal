package com.ptms.student;

import com.ptms.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import com.ptms.auth.CustomUserDetails;
import com.ptms.common.TeachingScope;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/students")
@RequiredArgsConstructor
@Tag(name = "Student Management", description = "Endpoints for managing students and bulk import")
public class StudentController {

    private final StudentService studentService;
    private final TeachingScope teachingScope;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER')")
    @Operation(summary = "Get students with optional filters and pagination")
    public ResponseEntity<ApiResponse<Page<StudentDto.Response>>> getStudents(
            @RequestParam(required = false) UUID collegeId,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String search,
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(studentService.getStudents(collegeId, department, year, search, pageable, teachingScope.allowedBatchIds(user))));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Get the signed-in student profile and batch")
    public ResponseEntity<ApiResponse<StudentDto.MeResponse>> getCurrentStudent(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(studentService.getCurrentStudent(userDetails.getUserId())));
    }

    @GetMapping("/me/skills")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Skill scores recorded for the signed-in student")
    public ResponseEntity<ApiResponse<java.util.List<StudentService.SkillScore>>> skills(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(studentService.skillsForCurrentStudent(userDetails.getUserId())));
    }

    @GetMapping("/me/comparison")
    @PreAuthorize("hasRole('STUDENT')")
    @Operation(summary = "Pre-training and post-training scores for the signed-in student")
    public ResponseEntity<ApiResponse<StudentService.Comparison>> comparison(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(studentService.comparisonForCurrentStudent(userDetails.getUserId())));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER') or #id == authentication.principal.userId")
    @Operation(summary = "Get student by ID")
    public ResponseEntity<ApiResponse<StudentDto.Response>> getStudentById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(studentService.getStudentById(id, teachingScope.allowedBatchIds(user))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a single student record")
    public ResponseEntity<ApiResponse<StudentDto.Response>> createStudent(
            @Valid @RequestBody StudentDto.CreateRequest request,
            @AuthenticationPrincipal com.ptms.auth.CustomUserDetails user
    ) {
        teachingScope.assertSameCollege(user, request.collegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(studentService.createStudent(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Update student details")
    public ResponseEntity<ApiResponse<StudentDto.Response>> updateStudent(
            @PathVariable UUID id,
            @RequestBody StudentDto.UpdateRequest request,
            @AuthenticationPrincipal com.ptms.auth.CustomUserDetails user
    ) {
        studentService.getStudentById(id, teachingScope.allowedBatchIds(user));
        return ResponseEntity.ok(ApiResponse.success(studentService.updateStudent(id, request)));
    }

    @PostMapping(value = "/import/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Check an import file without creating accounts")
    public ResponseEntity<ApiResponse<StudentDto.ImportPreview>> previewImport(
            @RequestParam("collegeId") UUID collegeId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal com.ptms.auth.CustomUserDetails user
    ) {
        teachingScope.assertSameCollege(user, collegeId);
        return ResponseEntity.ok(ApiResponse.success(studentService.previewImport(collegeId, file)));
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Bulk import students via CSV or Excel (.xlsx)")
    public ResponseEntity<ApiResponse<StudentDto.ImportResult>> importStudents(
            @RequestParam("collegeId") UUID collegeId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        teachingScope.assertSameCollege(userDetails, collegeId);
        UUID actorId = userDetails != null ? userDetails.getUserId() : null;
        return ResponseEntity.ok(ApiResponse.success("Import processed successfully", studentService.importStudents(collegeId, file, actorId)));
    }

    @GetMapping("/template")
    @Operation(summary = "Download student bulk import CSV template")
    public ResponseEntity<ByteArrayResource> downloadTemplate() {
        String csv = "register_number,full_name,email,phone,department,year_of_study,section\n" +
                     "REG2026001,John Doe,john.doe@example.com,9876543210,Computer Science,3,A\n" +
                     "REG2026002,Jane Smith,jane.smith@example.com,9876543211,Electronics,3,B\n";
        byte[] data = csv.getBytes(StandardCharsets.UTF_8);
        ByteArrayResource resource = new ByteArrayResource(data);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=student_import_template.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .contentLength(data.length)
                .body(resource);
    }
}
