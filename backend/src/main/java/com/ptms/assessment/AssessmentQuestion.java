package com.ptms.assessment;

import com.ptms.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;

@Entity
@Table(name = "assessment_questions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssessmentQuestion extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "template_id", nullable = false)
    private AssessmentTemplate template;

    @Column(name = "question_text", nullable = false, columnDefinition = "TEXT")
    private String questionText;

    @Column(name = "question_type", nullable = false, length = 30)
    private String questionType; // MCQ, TRUE_FALSE, SHORT_ANSWER, PARAGRAPH

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "options", columnDefinition = "jsonb")
    private String options; // Stored as comma-separated or JSON string

    @Column(name = "correct_answer", columnDefinition = "TEXT")
    private String correctAnswer;

    @Column(name = "marks", precision = 10, scale = 2)
    private BigDecimal marks;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(name = "explanation", columnDefinition = "TEXT")
    private String explanation;

    @Column(name = "scoring", nullable = false, length = 30)
    @Builder.Default
    private String scoring = "ALL_OR_NOTHING";

    @Column(name = "image_name")
    private String imageName;

    @Column(name = "image_key", length = 500)
    private String imageKey;

    @Column(name = "audio_name")
    private String audioName;

    @Column(name = "audio_key", length = 500)
    private String audioKey;
}
