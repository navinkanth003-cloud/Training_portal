package com.ptms.common;

import com.ptms.auth.CustomUserDetails;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.student.StudentRepository;
import com.ptms.teacher.TeacherRepository;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TeachingScope {

    private final TeacherRepository teacherRepository;
    private final TrainingSessionRepository sessionRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final StudentRepository studentRepository;

    /**
     * Null means the caller may see every batch. An empty set means they may see none.
     * General Admin may see every batch. Trainers are limited to batches on their timetable.
     * Students are limited to their active batches.
     */
    @Transactional(readOnly = true)
    public Set<UUID> allowedBatchIds(CustomUserDetails user) {
        if (user == null) {
            return Set.of();
        }
        if (hasRole(user, "ROLE_TEACHER")) {
            var trainer = teacherRepository.findByUserId(user.getUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
            Set<UUID> ids = new LinkedHashSet<>();
            sessionRepository.findByTeacherId(trainer.getId()).forEach(session -> {
                if (session.getBatch() != null) ids.add(session.getBatch().getId());
            });
            return ids;
        }
        if (hasRole(user, "ROLE_STUDENT")) {
            Set<UUID> ids = new LinkedHashSet<>();
            studentRepository.findByUserId(user.getUserId()).ifPresent(student ->
                    enrolmentRepository.findAllByStudentIdAndStatus(student.getId(), "ACTIVE")
                            .forEach(enrolment -> {
                                if (enrolment.getBatch() != null) ids.add(enrolment.getBatch().getId());
                            })
            );
            return ids;
        }
        return null;
    }

    public UUID requiredCollege(CustomUserDetails user) {
        return null;
    }

    public void assertSameCollege(CustomUserDetails user, UUID collegeId) {
        UUID limit = requiredCollege(user);
        if (limit != null && (collegeId == null || !limit.equals(collegeId))) {
            throw new BusinessException("That record is outside your college");
        }
    }

    public void assertBatch(Set<UUID> allowed, UUID batchId) {
        if (allowed != null && (batchId == null || !allowed.contains(batchId))) {
            throw new BusinessException("That record is outside the batches you can access");
        }
    }

    @Transactional(readOnly = true)
    public void assertOwnTeacher(CustomUserDetails user, UUID teacherId) {
        if (user == null || !hasRole(user, "ROLE_TEACHER")) {
            return;
        }
        var trainer = teacherRepository.findByUserId(user.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        if (!trainer.getId().equals(teacherId)) {
            throw new BusinessException("You can change only your own trainer profile");
        }
    }

    private boolean hasRole(CustomUserDetails user, String role) {
        return user.getAuthorities().stream().anyMatch(authority -> role.equals(authority.getAuthority()));
    }
}
