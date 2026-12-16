package com.ptms.assignment;

import com.ptms.batch.Batch;
import com.ptms.common.BaseEntity;
import com.ptms.curriculum.CurriculumModule;
import com.ptms.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "assignments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Assignment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "module_id")
    private CurriculumModule module;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    private Batch batch;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "instructions", columnDefinition = "TEXT")
    private String instructions;

    @Column(name = "prompt_audio_name")
    private String promptAudioName;

    @Column(name = "prompt_audio_key", length = 500)
    private String promptAudioKey;

    @Column(name = "prompt_image_name")
    private String promptImageName;

    @Column(name = "prompt_image_key", length = 500)
    private String promptImageKey;

    @Column(name = "due_at")
    private LocalDateTime dueAt;

    @Column(name = "allow_resubmission", nullable = false)
    @Builder.Default
    private Boolean allowResubmission = false;

    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private String status = "PUBLISHED"; // DRAFT, PUBLISHED, CLOSED

    @Column(name = "response_type", nullable = false, length = 20)
    @Builder.Default
    private String responseType = "WRITTEN";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_user")
    private User createdByUser;

    @OneToMany(mappedBy = "assignment", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<AssignmentSubmission> submissions = new ArrayList<>();
}
