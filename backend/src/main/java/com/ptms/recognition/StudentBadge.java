package com.ptms.recognition;

import com.ptms.common.BaseEntity;
import com.ptms.student.Student;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "student_badges", uniqueConstraints = {
        @UniqueConstraint(name = "uq_student_badge", columnNames = {"student_id", "badge_code"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentBadge extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(name = "badge_code", nullable = false, length = 40)
    private String badgeCode;

    @Column(name = "title", nullable = false, length = 120)
    private String title;

    @Column(name = "detail", nullable = false)
    private String detail;

    @Column(name = "earned_at", nullable = false)
    private LocalDateTime earnedAt;
}
