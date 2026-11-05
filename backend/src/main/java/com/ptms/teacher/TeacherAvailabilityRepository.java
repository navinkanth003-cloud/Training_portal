package com.ptms.teacher;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface TeacherAvailabilityRepository extends JpaRepository<TeacherAvailability, UUID> {
    List<TeacherAvailability> findByTeacherIdAndAvailableDate(UUID teacherId, LocalDate availableDate);
    List<TeacherAvailability> findByTeacherId(UUID teacherId);

    @Query("SELECT ta FROM TeacherAvailability ta WHERE ta.teacher.id = :teacherId " +
           "AND ta.availableDate = :date " +
           "AND ta.status = 'AVAILABLE' " +
           "AND ta.startTime <= :startTime AND ta.endTime >= :endTime")
    List<TeacherAvailability> findMatchingAvailability(
            @Param("teacherId") UUID teacherId,
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime
    );
}
