package com.ptms.note;

import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.teacher.TeacherRepository;
import com.ptms.timetable.TrainingSessionRepository;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TrainerNoteService {

    private final TrainerNoteRepository noteRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;
    private final TrainingSessionRepository sessionRepository;
    private final BatchEnrolmentRepository enrolmentRepository;

    @Transactional(readOnly = true)
    public List<NoteView> list(UUID studentId, UUID userId, boolean teacher) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        assertCanSee(student, userId, teacher);
        return noteRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream().map(this::map).toList();
    }

    @Transactional
    public NoteView add(UUID studentId, String body, UUID userId, boolean teacher) {
        if (body == null || body.isBlank()) {
            throw new BusinessException("Write a note before saving");
        }
        if (body.trim().length() > 1000) {
            throw new BusinessException("Keep the note within 1000 characters");
        }
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        assertCanSee(student, userId, teacher);
        var author = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        TrainerNote saved = noteRepository.save(TrainerNote.builder()
                .student(student)
                .author(author)
                .body(body.trim())
                .build());
        return map(saved);
    }

    private void assertCanSee(Student student, UUID userId, boolean teacher) {
        if (!teacher) {
            return;
        }
        var trainer = teacherRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        Set<UUID> batches = new LinkedHashSet<>();
        sessionRepository.findByTeacherId(trainer.getId()).forEach(session -> batches.add(session.getBatch().getId()));
        var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
        if (enrolment.isEmpty() || !batches.contains(enrolment.get().getBatch().getId())) {
            throw new BusinessException("This student is not in a batch you teach");
        }
    }

    private NoteView map(TrainerNote note) {
        return new NoteView(note.getId(), note.getBody(), note.getAuthor().getFullName(), note.getCreatedAt());
    }

    public record NoteView(UUID id, String body, String authorName, LocalDateTime createdAt) {}
}
