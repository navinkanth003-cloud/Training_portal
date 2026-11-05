package com.ptms.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ScheduleChangeRequestRepository extends JpaRepository<ScheduleChangeRequest, UUID> {
    List<ScheduleChangeRequest> findBySessionId(UUID sessionId);
    List<ScheduleChangeRequest> findByStatus(String status);
}
