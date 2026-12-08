package com.ptms.notification;

import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final BatchEnrolmentRepository enrolmentRepository;

    @Transactional(readOnly = true)
    public List<NotificationDto.Response> getUserNotifications(UUID userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void markAsRead(UUID notificationId) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            n.setReadAt(LocalDateTime.now());
            notificationRepository.save(n);
        });
    }

    @Transactional
    public void createNotification(UUID userId, String title, String message, String type, String refType, UUID refId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return;

        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .referenceType(refType)
                .referenceId(refId)
                .build();

        notificationRepository.save(notification);
    }

    @Transactional
    public int announce(UUID batchId, String title, String message) {
        var enrolments = batchId == null
                ? enrolmentRepository.findAll().stream().filter(item -> "ACTIVE".equals(item.getStatus())).toList()
                : enrolmentRepository.findActiveWithStudentByBatchId(batchId);
        enrolments.forEach(enrolment -> createNotification(
                enrolment.getStudent().getUser().getId(),
                title,
                message,
                "ANNOUNCEMENT",
                "BATCH",
                batchId
        ));
        return enrolments.size();
    }

    private NotificationDto.Response mapToResponse(Notification n) {
        return new NotificationDto.Response(
                n.getId(),
                n.getTitle(),
                n.getMessage(),
                n.getType(),
                n.getReferenceType(),
                n.getReferenceId(),
                n.getReadAt(),
                n.getCreatedAt()
        );
    }
}
