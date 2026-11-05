package com.ptms.batch;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class BatchDto {

    public record Response(
            UUID id,
            UUID programmeId,
            String programmeName,
            String batchName,
            Integer capacity,
            long enrolledCount,
            int vacancy,
            String status,
            LocalDateTime createdAt
    ) {}

    public record CreateRequest(
            @NotNull(message = "Programme ID is required")
            UUID programmeId,

            @NotBlank(message = "Batch name is required")
            String batchName,

            @Min(value = 1, message = "Capacity must be at least 1")
            Integer capacity
    ) {}

    public record GenerateRequest(
            @NotNull(message = "Programme ID is required")
            UUID programmeId,

            @Min(value = 1, message = "Number of batches must be at least 1")
            Integer numberOfBatches,

            @Min(value = 1, message = "Capacity per batch must be at least 1")
            Integer capacityPerBatch,

            String namingPrefix
    ) {}

    public record AllocateRequest(
            @NotNull(message = "Batch ID is required")
            UUID batchId,

            @NotEmpty(message = "Student IDs cannot be empty")
            List<UUID> studentIds
    ) {}

    public record TransferRequest(
            @NotNull(message = "Student ID is required")
            UUID studentId,

            @NotNull(message = "New Batch ID is required")
            UUID newBatchId,

            String reason
    ) {}

    public record EnrolmentResponse(
            UUID id,
            UUID studentId,
            String registerNumber,
            String fullName,
            String email,
            String department,
            Integer yearOfStudy,
            String section,
            LocalDateTime enrolledAt
    ) {}
}
