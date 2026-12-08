package com.ptms.programme;

import com.ptms.college.College;
import com.ptms.college.CollegeRepository;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.curriculum.CurriculumVersion;
import com.ptms.curriculum.CurriculumVersionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProgrammeService {

    private final ProgrammeRepository programmeRepository;
    private final CollegeRepository collegeRepository;
    private final CurriculumVersionRepository curriculumVersionRepository;

    @Transactional(readOnly = true)
    public Page<ProgrammeDto.Response> getProgrammes(UUID collegeId, Pageable pageable) {
        if (collegeId != null) {
            return programmeRepository.findByCollegeId(collegeId, pageable).map(this::mapToResponse);
        }
        return programmeRepository.findAll(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public ProgrammeDto.Response getProgrammeById(UUID id) {
        Programme programme = programmeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + id));
        return mapToResponse(programme);
    }

    @Transactional
    public ProgrammeDto.Response createProgramme(ProgrammeDto.CreateRequest request) {
        College college = collegeRepository.findById(request.collegeId())
                .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + request.collegeId()));

        Programme programme = Programme.builder()
                .college(college)
                .name(request.name())
                .level(request.level() != null ? request.level() : "Beginner")
                .totalHours(request.totalHours() != null ? request.totalHours() : 30)
                .startDate(request.startDate())
                .endDate(request.endDate())
                .defaultBatchSize(request.defaultBatchSize() != null ? request.defaultBatchSize() : 40)
                .status("ACTIVE")
                .build();

        Programme saved = programmeRepository.save(programme);
        curriculumVersionRepository.save(CurriculumVersion.builder()
                .programme(saved)
                .versionNumber(1)
                .status("DRAFT")
                .build());
        return mapToResponse(saved);
    }

    @Transactional
    public ProgrammeDto.Response updateProgramme(UUID id, ProgrammeDto.UpdateRequest request) {
        Programme programme = programmeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + id));

        if (request.name() != null) programme.setName(request.name());
        if (request.level() != null) programme.setLevel(request.level());
        if (request.totalHours() != null) programme.setTotalHours(request.totalHours());
        if (request.startDate() != null) programme.setStartDate(request.startDate());
        if (request.endDate() != null) programme.setEndDate(request.endDate());
        if (request.defaultBatchSize() != null) programme.setDefaultBatchSize(request.defaultBatchSize());
        if (request.status() != null) programme.setStatus(request.status());

        return mapToResponse(programmeRepository.save(programme));
    }

    public ProgrammeDto.Response mapToResponse(Programme p) {
        return new ProgrammeDto.Response(
                p.getId(),
                p.getCollege().getId(),
                p.getCollege().getName(),
                p.getName(),
                p.getLevel(),
                p.getTotalHours(),
                p.getStartDate(),
                p.getEndDate(),
                p.getDefaultBatchSize(),
                p.getStatus(),
                p.getCreatedAt()
        );
    }
}
