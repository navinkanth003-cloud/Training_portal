package com.ptms.settings;

import com.ptms.common.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class SettingsService {

    private final PortalSettingsRepository repository;

    @Transactional(readOnly = true)
    public Settings current() {
        PortalSettings row = repository.findAll().stream().findFirst()
                .orElseThrow(() -> new BusinessException("Portal settings are missing"));
        return map(row);
    }

    @Transactional
    public Settings update(BigDecimal attendanceThreshold, BigDecimal completionAttendance, BigDecimal completionSessionPercent) {
        PortalSettings row = repository.findAll().stream().findFirst()
                .orElseThrow(() -> new BusinessException("Portal settings are missing"));
        row.setAttendanceThreshold(check(attendanceThreshold));
        row.setCompletionAttendance(check(completionAttendance));
        row.setCompletionSessionPercent(check(completionSessionPercent));
        return map(repository.save(row));
    }

    private BigDecimal check(BigDecimal value) {
        if (value == null || value.doubleValue() < 0 || value.doubleValue() > 100) {
            throw new BusinessException("Thresholds must be between 0 and 100");
        }
        return value;
    }

    private Settings map(PortalSettings row) {
        return new Settings(row.getAttendanceThreshold(), row.getCompletionAttendance(), row.getCompletionSessionPercent());
    }

    public record Settings(BigDecimal attendanceThreshold, BigDecimal completionAttendance, BigDecimal completionSessionPercent) {}
}
