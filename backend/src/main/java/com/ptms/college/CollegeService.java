package com.ptms.college;

import com.ptms.common.exception.DuplicateResourceException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.organization.Organization;
import com.ptms.organization.OrganizationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CollegeService {

    private final CollegeRepository collegeRepository;
    private final OrganizationRepository organizationRepository;

    @Transactional(readOnly = true)
    public Page<CollegeDto.Response> getAllColleges(Pageable pageable, UUID onlyId) {
        if (onlyId != null) {
            return new PageImpl<>(List.of(getCollegeById(onlyId)), pageable, 1);
        }
        return collegeRepository.findAll(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public CollegeDto.Response getCollegeById(UUID id) {
        College college = collegeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + id));
        return mapToResponse(college);
    }

    @Transactional
    public CollegeDto.Response createCollege(CollegeDto.CreateRequest request) {
        if (collegeRepository.existsByCode(request.code())) {
            throw new DuplicateResourceException("College already exists with code: " + request.code());
        }

        Organization organization = organizationRepository.findById(request.organizationId())
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with id: " + request.organizationId()));

        College college = College.builder()
                .organization(organization)
                .name(request.name())
                .code(request.code())
                .address(request.address())
                .city(request.city())
                .state(request.state())
                .phone(request.phone())
                .email(request.email())
                .status("ACTIVE")
                .build();

        return mapToResponse(collegeRepository.save(college));
    }

    @Transactional
    public CollegeDto.Response updateCollege(UUID id, CollegeDto.UpdateRequest request) {
        College college = collegeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + id));

        if (request.name() != null) college.setName(request.name());
        if (request.address() != null) college.setAddress(request.address());
        if (request.city() != null) college.setCity(request.city());
        if (request.state() != null) college.setState(request.state());
        if (request.phone() != null) college.setPhone(request.phone());
        if (request.email() != null) college.setEmail(request.email());
        if (request.status() != null) college.setStatus(request.status());

        return mapToResponse(collegeRepository.save(college));
    }

    @Transactional
    public void deleteCollege(UUID id) {
        if (!collegeRepository.existsById(id)) {
            throw new ResourceNotFoundException("College not found with id: " + id);
        }
        collegeRepository.deleteById(id);
    }

    public CollegeDto.Response mapToResponse(College college) {
        return new CollegeDto.Response(
                college.getId(),
                college.getOrganization().getId(),
                college.getName(),
                college.getCode(),
                college.getAddress(),
                college.getCity(),
                college.getState(),
                college.getPhone(),
                college.getEmail(),
                college.getStatus(),
                college.getCreatedAt()
        );
    }
}
