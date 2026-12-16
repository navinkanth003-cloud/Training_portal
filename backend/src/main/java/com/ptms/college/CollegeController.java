package com.ptms.college;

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
@RequestMapping("/api/v1/colleges")
@RequiredArgsConstructor
@Tag(name = "College Management", description = "Endpoints for managing colleges")
public class CollegeController {

    private final CollegeService collegeService;
    private final TeachingScope teachingScope;

    @GetMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get all colleges with pagination")
    public ResponseEntity<ApiResponse<Page<CollegeDto.Response>>> getAllColleges(
            Pageable pageable,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return ResponseEntity.ok(ApiResponse.success(collegeService.getAllColleges(pageable, teachingScope.requiredCollege(user))));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Get college by ID")
    public ResponseEntity<ApiResponse<CollegeDto.Response>> getCollegeById(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        teachingScope.assertSameCollege(user, id);
        return ResponseEntity.ok(ApiResponse.success(collegeService.getCollegeById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Create a new college")
    public ResponseEntity<ApiResponse<CollegeDto.Response>> createCollege(@Valid @RequestBody CollegeDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(collegeService.createCollege(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Update an existing college")
    public ResponseEntity<ApiResponse<CollegeDto.Response>> updateCollege(@PathVariable UUID id, @RequestBody CollegeDto.UpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.success(collegeService.updateCollege(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('VENDOR_ADMIN', 'COLLEGE_ADMIN')")
    @Operation(summary = "Delete college by ID")
    public ResponseEntity<ApiResponse<Void>> deleteCollege(@PathVariable UUID id) {
        collegeService.deleteCollege(id);
        return ResponseEntity.ok(ApiResponse.success("College deleted successfully", null));
    }
}
