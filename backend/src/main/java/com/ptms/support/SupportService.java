package com.ptms.support;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.student.StudentRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SupportService {

    private final SupportRequestRepository repository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;

    @Transactional
    public Ticket create(UUID userId, String category, String subject, String message) {
        User requester = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (subject == null || subject.isBlank() || message == null || message.isBlank()) {
            throw new BusinessException("Subject and message are required");
        }
        SupportRequest saved = repository.save(SupportRequest.builder()
                .requester(requester)
                .category(category == null || category.isBlank() ? "GENERAL" : category.trim().toUpperCase())
                .subject(subject.trim())
                .message(message.trim())
                .status("OPEN")
                .build());
        return map(saved);
    }

    @Transactional(readOnly = true)
    public List<Ticket> mine(UUID userId) {
        return repository.findByRequesterIdOrderByCreatedAtDesc(userId).stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public List<Ticket> all(UUID collegeId) {
        return repository.findRecent().stream()
                .filter(row -> collegeId == null || inCollege(row.getRequester(), collegeId))
                .map(this::map)
                .toList();
    }

    private boolean inCollege(User user, UUID collegeId) {
        if (user.getUserRoles() != null && user.getUserRoles().stream().anyMatch(role -> role.getCollege() != null && collegeId.equals(role.getCollege().getId()))) {
            return true;
        }
        return studentRepository.findByUserId(user.getId())
                .map(student -> student.getCollege() != null && collegeId.equals(student.getCollege().getId()))
                .orElse(false);
    }

    @Transactional
    public Ticket respond(UUID id, UUID staffId, String response, String status, UUID collegeId) {
        SupportRequest request = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Support request not found"));
        if (collegeId != null && !inCollege(request.getRequester(), collegeId)) {
            throw new BusinessException("That record is outside your college");
        }
        request.setResponse(response);
        request.setStatus(status == null || status.isBlank() ? "ANSWERED" : status.trim().toUpperCase());
        request.setRespondedBy(userRepository.findById(staffId).orElse(null));
        return map(repository.save(request));
    }

    private Ticket map(SupportRequest request) {
        return new Ticket(
                request.getId(),
                request.getRequester().getFullName(),
                request.getCategory(),
                request.getSubject(),
                request.getMessage(),
                request.getStatus(),
                request.getResponse(),
                request.getCreatedAt()
        );
    }

    public record Ticket(
            UUID id,
            String requester,
            String category,
            String subject,
            String message,
            String status,
            String response,
            LocalDateTime createdAt
    ) {}
}
