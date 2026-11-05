package com.ptms.session;

import java.time.LocalDateTime;
import java.util.UUID;

public class SessionDto {

    public record CompletionRequest(
            String topicsCovered,
            String activitiesConducted,
            String notes
    ) {}

    public record CompletionResponse(
            UUID id,
            UUID sessionId,
            LocalDateTime startedAt,
            LocalDateTime completedAt,
            String topicsCovered,
            String activitiesConducted,
            String notes,
            String submittedByName,
            LocalDateTime createdAt
    ) {}
}
