package com.ptms.certificate;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CertificateRepository extends JpaRepository<Certificate, UUID> {
    Optional<Certificate> findByCertificateCode(String certificateCode);
    Optional<Certificate> findByStudentIdAndProgrammeId(UUID studentId, UUID programmeId);
    List<Certificate> findByStudentId(UUID studentId);
}
