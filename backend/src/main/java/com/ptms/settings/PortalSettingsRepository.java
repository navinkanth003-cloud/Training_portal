package com.ptms.settings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface PortalSettingsRepository extends JpaRepository<PortalSettings, UUID> {
}
