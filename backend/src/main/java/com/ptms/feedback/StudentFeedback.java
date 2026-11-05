package com.ptms.feedback;

import com.ptms.common.BaseEntity;
import com.ptms.student.Student;
import com.ptms.timetable.TrainingSession;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "student_feedback")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentFeedback extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id")
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private TrainingSession session;

    @Column(name = "rating", nullable = false)
    private Integer rating; // 1 to 5

    @Column(name = "trainer_rating")
    private Integer trainerRating; // 1 to 5

    @Column(name = "course_rating")
    private Integer courseRating; // 1 to 5

    @Column(name = "comments", columnDefinition = "TEXT")
    private String comments;

    @Column(name = "is_anonymous", nullable = false)
    @Builder.Default
    private Boolean isAnonymous = false;
}
