package com.ptms.batch;

import com.ptms.common.BaseEntity;
import com.ptms.programme.Programme;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "batches", uniqueConstraints = {
        @UniqueConstraint(name = "uq_programme_batch", columnNames = {"programme_id", "batch_name"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Batch extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "programme_id", nullable = false)
    private Programme programme;

    @Column(name = "batch_name", nullable = false, length = 100)
    private String batchName;

    @Column(name = "capacity", nullable = false)
    @Builder.Default
    private Integer capacity = 40;

    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private String status = "ACTIVE";

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<BatchEnrolment> enrolments = new ArrayList<>();
}
