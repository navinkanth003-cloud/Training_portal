package com.ptms.teacher;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public class TeacherDto {

    public record Response(
            UUID id,
            UUID userId,
            String fullName,
            String email,
            String phone,
            String qualification,
            Integer experienceYears,
            String specialization,
            String status,
            LocalDateTime createdAt,
            List<CertificationView> certifications
    ) {}

    public record CertificationInput(String title, String issuer, LocalDate issuedOn, String fileName, String fileBase64) {}

    public record CertificationView(UUID id, String title, String issuer, LocalDate issuedOn, Boolean hasFile, String fileName) {}

    public record CertificateFile(java.nio.file.Path path, String fileName) {}

    public record CreateRequest(
            @NotBlank(message = "Full name is required")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            String phone,
            String qualification,
            Integer experienceYears,
            String specialization,
            List<CertificationInput> certifications
    ) {}

    public record UpdateRequest(
            String fullName,
            String phone,
            String qualification,
            Integer experienceYears,
            String specialization,
            String status
    ) {}

    public record AvailabilityRequest(
            @NotNull(message = "Available date is required")
            LocalDate availableDate,

            @NotNull(message = "Start time is required")
            LocalTime startTime,

            @NotNull(message = "End time is required")
            LocalTime endTime,

            String status
    ) {}

    public record RosterStudent(
            UUID id,
            String registerNumber,
            String fullName,
            String email,
            String department,
            Integer yearOfStudy,
            String batchName,
            String status
    ) {}

    public record AvailabilityResponse(
            UUID id,
            UUID teacherId,
            LocalDate availableDate,
            LocalTime startTime,
            LocalTime endTime,
            String status
    ) {}
}
