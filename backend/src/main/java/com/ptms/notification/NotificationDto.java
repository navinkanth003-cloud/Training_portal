package com.ptms.notification;

import java.time.LocalDateTime;
import java.util.UUID;

public class NotificationDto {

    public record Response(
            UUID id,
            String title,
            String message,
            String type,
            String referenceType,
            UUID referenceId,
            LocalDateTime readAt,
            LocalDateTime createdAt
    ) {}
}
