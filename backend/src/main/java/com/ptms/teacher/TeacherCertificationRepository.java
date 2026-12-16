package com.ptms.teacher;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TeacherCertificationRepository extends JpaRepository<TeacherCertification, UUID> {
    List<TeacherCertification> findByTeacherIdOrderByIssuedOnDesc(UUID teacherId);
}
