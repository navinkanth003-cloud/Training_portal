package com.ptms.programme;

import com.ptms.college.College;
import com.ptms.common.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "programmes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Programme extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "college_id", nullable = false)
    private College college;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "level", length = 50)
    private String level;

    @Column(name = "total_hours")
    private Integer totalHours;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "default_batch_size")
    @Builder.Default
    private Integer defaultBatchSize = 40;

    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private String status = "DRAFT";
}
