package com.ptms.student;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class StudentDto {

    public record Response(
            UUID id,
            UUID userId,
            UUID collegeId,
            String collegeName,
            String registerNumber,
            String fullName,
            String email,
            String phone,
            String department,
            Integer yearOfStudy,
            String section,
            String status,
            String batchName,
            LocalDateTime createdAt
    ) {}

    public record CreateRequest(
            @NotNull(message = "College ID is required")
            UUID collegeId,

            @NotBlank(message = "Register number is required")
            String registerNumber,

            @NotBlank(message = "Full name is required")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            String phone,
            String department,
            Integer yearOfStudy,
            String section
    ) {}

    public record UpdateRequest(
            String fullName,
            String phone,
            String department,
            Integer yearOfStudy,
            String section,
            String status
    ) {}

    public record ImportRow(
            int rowNumber,
            String registerNumber,
            String fullName,
            String email,
            String phone,
            String department,
            Integer yearOfStudy,
            String section,
            boolean valid,
            String errorMessage
    ) {}

    public record MeResponse(
            UUID id,
            String registerNumber,
            String fullName,
            String email,
            String phone,
            String department,
            Integer yearOfStudy,
            String section,
            UUID batchId,
            String batchName,
            String programmeName
    ) {}

    public record ImportPreview(
            int total,
            int ready,
            int duplicates,
            int invalid,
            List<ImportRow> rows
    ) {}

    public record ImportResult(
            int totalProcessed,
            int totalCreated,
            int totalSkipped,
            int totalFailed,
            List<ImportRow> failedRows
    ) {}
}
