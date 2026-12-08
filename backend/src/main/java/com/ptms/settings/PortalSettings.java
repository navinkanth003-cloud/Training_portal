package com.ptms.settings;

import com.ptms.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "portal_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PortalSettings extends BaseEntity {

    @Column(name = "attendance_threshold", nullable = false, precision = 5, scale = 2)
    private BigDecimal attendanceThreshold;

    @Column(name = "completion_attendance", nullable = false, precision = 5, scale = 2)
    private BigDecimal completionAttendance;

    @Column(name = "completion_session_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal completionSessionPercent;
}
