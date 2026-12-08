package com.ptms.feedback;

import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

public class FeedbackDto {

    public record SubmitRequest(
            @NotNull UUID sessionId,
            @NotNull @Min(1) @Max(5) Integer rating,
            @Min(1) @Max(5) Integer trainerRating,
            @Min(1) @Max(5) Integer courseRating,
            String comments,
            Boolean isAnonymous
    ) {}

    public record Response(
            UUID id,
            UUID sessionId,
            String studentName,
            Integer rating,
            Integer trainerRating,
            Integer courseRating,
            String comments,
            Boolean isAnonymous,
            LocalDateTime createdAt,
            String sessionLabel,
            String trainerNames
    ) {}
}
