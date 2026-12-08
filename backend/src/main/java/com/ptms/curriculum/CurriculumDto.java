package com.ptms.curriculum;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class CurriculumDto {

    public record VersionResponse(
            UUID id,
            UUID programmeId,
            Integer versionNumber,
            String status,
            LocalDateTime publishedAt,
            List<ModuleResponse> modules
    ) {}

    public record ModuleResponse(
            UUID id,
            UUID curriculumVersionId,
            Integer dayNumber,
            String title,
            BigDecimal durationHours,
            String objectives,
            String teachingNotes,
            List<TopicResponse> topics,
            List<ActivityResponse> activities,
            List<MaterialResponse> materials
    ) {}

    public record TopicResponse(
            UUID id,
            String topicName,
            String description,
            Integer sortOrder
    ) {}

    public record ActivityResponse(
            UUID id,
            String activityName,
            String description,
            Integer sortOrder
    ) {}

    public record MaterialResponse(
            UUID id,
            String title,
            String fileName,
            String fileType,
            Long fileSize,
            String externalUrl
    ) {}

    public record CreateModuleRequest(
            @NotNull(message = "Day number is required")
            Integer dayNumber,

            @NotBlank(message = "Title is required")
            String title,

            BigDecimal durationHours,
            String objectives,
            String teachingNotes
    ) {}
}
