package com.ptms.note;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TrainerNoteRepository extends JpaRepository<TrainerNote, UUID> {
    List<TrainerNote> findByStudentIdOrderByCreatedAtDesc(UUID studentId);
}
