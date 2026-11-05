package com.ptms.batch;

import com.ptms.common.BaseEntity;
import com.ptms.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "batch_transfer_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchTransferHistory extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "enrolment_id", nullable = false)
    private BatchEnrolment enrolment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "old_batch_id", nullable = false)
    private Batch oldBatch;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "new_batch_id", nullable = false)
    private Batch newBatch;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "effective_date", nullable = false)
    @Builder.Default
    private LocalDate effectiveDate = LocalDate.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by")
    private User changedBy;
}
