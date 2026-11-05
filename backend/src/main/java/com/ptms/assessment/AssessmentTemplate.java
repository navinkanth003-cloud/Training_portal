package com.ptms.assessment;

import com.ptms.common.BaseEntity;
import com.ptms.programme.Programme;
import com.ptms.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "assessment_templates")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssessmentTemplate extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "programme_id")
    private Programme programme;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "assessment_type", nullable = false, length = 30)
    private String assessmentType; // PRE_TRAINING, MODULE, ASSIGNMENT, POST_TRAINING

    @Column(name = "max_marks", precision = 10, scale = 2)
    private BigDecimal maxMarks;

    @Column(name = "time_limit_minutes")
    private Integer timeLimitMinutes;

    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private String status = "PUBLISHED"; // DRAFT, PUBLISHED, ARCHIVED

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_user")
    private User createdByUser;

    @OneToMany(mappedBy = "template", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @OrderBy("sortOrder ASC")
    private List<AssessmentCriteria> criteria = new ArrayList<>();

    @OneToMany(mappedBy = "template", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @OrderBy("sortOrder ASC")
    private List<AssessmentQuestion> questions = new ArrayList<>();
}
