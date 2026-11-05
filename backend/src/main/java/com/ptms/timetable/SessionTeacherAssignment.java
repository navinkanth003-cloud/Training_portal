package com.ptms.timetable;

import com.ptms.common.BaseEntity;
import com.ptms.teacher.Teacher;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "session_teacher_assignments", uniqueConstraints = {
        @UniqueConstraint(name = "uq_session_teacher", columnNames = {"session_id", "teacher_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SessionTeacherAssignment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    private TrainingSession session;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "teacher_id", nullable = false)
    private Teacher teacher;

    @Column(name = "assignment_type", nullable = false, length = 20)
    @Builder.Default
    private String assignmentType = "PRIMARY";
}
