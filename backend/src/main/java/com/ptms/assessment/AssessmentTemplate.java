package com.ptms.assessment;

import com.ptms.common.BaseEntity;
import com.ptms.programme.Programme;
import com.ptms.student.Student;
import com.ptms.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_student_id")
    private Student targetStudent;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "assessment_type", nullable = false, length = 30)
    private String assessmentType; // PRE_TRAINING, MODULE, ASSIGNMENT, POST_TRAINING

    @Column(name = "max_marks", precision = 10, scale = 2)
    private BigDecimal maxMarks;

    @Column(name = "time_limit_minutes")
    private Integer timeLimitMinutes;

    @Column(name = "prompt_audio_name")
    private String promptAudioName;

    @Column(name = "prompt_audio_key", length = 500)
    private String promptAudioKey;

    @Column(name = "score_reveal", nullable = false, length = 30)
    @Builder.Default
    private String scoreReveal = "IMMEDIATE";

    @Column(name = "score_reveal_minutes")
    private Integer scoreRevealMinutes;

    @Column(name = "instructions", columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "exam_mode", nullable = false, length = 20)
    @Builder.Default
    private String examMode = "PRACTICE";

    @Column(name = "available_from")
    private LocalDateTime availableFrom;

    @Column(name = "available_until")
    private LocalDateTime availableUntil;

    @Column(name = "pass_marks", precision = 10, scale = 2)
    private BigDecimal passMarks;

    @Column(name = "max_attempts", nullable = false)
    @Builder.Default
    private Integer maxAttempts = 1;

    @Column(name = "shuffle_questions", nullable = false)
    @Builder.Default
    private Boolean shuffleQuestions = false;

    @Column(name = "shuffle_options", nullable = false)
    @Builder.Default
    private Boolean shuffleOptions = false;

    @Column(name = "navigation", nullable = false, length = 20)
    @Builder.Default
    private String navigation = "FREE";

    @Column(name = "focus_policy", nullable = false, length = 20)
    @Builder.Default
    private String focusPolicy = "OFF";

    @Column(name = "focus_limit")
    private Integer focusLimit;

    @Column(name = "release_answers", nullable = false)
    @Builder.Default
    private Boolean releaseAnswers = false;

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
