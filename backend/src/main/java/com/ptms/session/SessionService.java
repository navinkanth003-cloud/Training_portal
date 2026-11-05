package com.ptms.session;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SessionService {

    private final TrainingSessionRepository sessionRepository;
    private final SessionCompletionRecordRepository completionRepository;
    private final UserRepository userRepository;

    @Transactional
    public void startSession(UUID sessionId) {
        TrainingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + sessionId));

        if ("COMPLETED".equals(session.getStatus())) {
            throw new BusinessException("Session is already completed");
        }

        session.setStatus("IN_PROGRESS");
        sessionRepository.save(session);

        SessionCompletionRecord record = completionRepository.findBySessionId(sessionId)
                .orElseGet(() -> SessionCompletionRecord.builder()
                        .session(session)
                        .startedAt(LocalDateTime.now())
                        .build());

        if (record.getStartedAt() == null) {
            record.setStartedAt(LocalDateTime.now());
        }
        completionRepository.save(record);
    }

    @Transactional
    public SessionDto.CompletionResponse completeSession(UUID sessionId, SessionDto.CompletionRequest request, UUID userId) {
        TrainingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + sessionId));

        session.setStatus("COMPLETED");
        sessionRepository.save(session);

        User user = userId != null ? userRepository.findById(userId).orElse(null) : null;

        SessionCompletionRecord record = completionRepository.findBySessionId(sessionId)
                .orElseGet(() -> SessionCompletionRecord.builder()
                        .session(session)
                        .startedAt(LocalDateTime.now())
                        .build());

        record.setCompletedAt(LocalDateTime.now());
        record.setTopicsCovered(request.topicsCovered());
        record.setActivitiesConducted(request.activitiesConducted());
        record.setNotes(request.notes());
        record.setSubmittedBy(user);

        SessionCompletionRecord saved = completionRepository.save(record);

        return new SessionDto.CompletionResponse(
                saved.getId(),
                saved.getSession().getId(),
                saved.getStartedAt(),
                saved.getCompletedAt(),
                saved.getTopicsCovered(),
                saved.getActivitiesConducted(),
                saved.getNotes(),
                user != null ? user.getFullName() : null,
                saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public SessionDto.CompletionResponse getCompletionRecord(UUID sessionId) {
        SessionCompletionRecord record = completionRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Completion record not found for session: " + sessionId));

        return new SessionDto.CompletionResponse(
                record.getId(),
                record.getSession().getId(),
                record.getStartedAt(),
                record.getCompletedAt(),
                record.getTopicsCovered(),
                record.getActivitiesConducted(),
                record.getNotes(),
                record.getSubmittedBy() != null ? record.getSubmittedBy().getFullName() : null,
                record.getCreatedAt()
        );
    }
}
