package com.ptms.student;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StudentRepository extends JpaRepository<Student, UUID> {
    Optional<Student> findByUserId(UUID userId);
    Optional<Student> findByCollegeIdAndRegisterNumber(UUID collegeId, String registerNumber);
    boolean existsByCollegeIdAndRegisterNumber(UUID collegeId, String registerNumber);

    Page<Student> findByCollegeId(UUID collegeId, Pageable pageable);

    @Query("SELECT s FROM Student s WHERE s.college.id = :collegeId " +
           "AND (:department IS NULL OR s.department = :department) " +
           "AND (:yearOfStudy IS NULL OR s.yearOfStudy = :yearOfStudy) " +
           "AND (:search IS NULL OR LOWER(s.registerNumber) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "     OR LOWER(s.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "     OR LOWER(s.user.email) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Student> findWithFilters(
            @Param("collegeId") UUID collegeId,
            @Param("department") String department,
            @Param("yearOfStudy") Integer yearOfStudy,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("SELECT s FROM Student s WHERE s.college.id = :collegeId " +
           "AND s.id NOT IN (SELECT be.student.id FROM BatchEnrolment be WHERE be.status = 'ACTIVE')")
    List<Student> findUnallocatedStudentsByCollege(@Param("collegeId") UUID collegeId);
}
