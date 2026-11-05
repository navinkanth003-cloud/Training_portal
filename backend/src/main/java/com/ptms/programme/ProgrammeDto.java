package com.ptms.programme;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public class ProgrammeDto {

    public record Response(
            UUID id,
            UUID collegeId,
            String collegeName,
            String name,
            String level,
            Integer totalHours,
            LocalDate startDate,
            LocalDate endDate,
            Integer defaultBatchSize,
            String status,
            LocalDateTime createdAt
    ) {}

    public record CreateRequest(
            @NotNull(message = "College ID is required")
            UUID collegeId,

            @NotBlank(message = "Programme name is required")
            String name,

            String level,
            Integer totalHours,
            LocalDate startDate,
            LocalDate endDate,
            Integer defaultBatchSize
    ) {}

    public record UpdateRequest(
            String name,
            String level,
            Integer totalHours,
            LocalDate startDate,
            LocalDate endDate,
            Integer defaultBatchSize,
            String status
    ) {}
}
