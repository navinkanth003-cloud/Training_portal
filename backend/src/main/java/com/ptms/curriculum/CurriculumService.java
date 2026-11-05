package com.ptms.curriculum;

import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CurriculumService {

    private final CurriculumVersionRepository versionRepository;
    private final CurriculumModuleRepository moduleRepository;
    private final ProgrammeRepository programmeRepository;

    @Transactional(readOnly = true)
    public List<CurriculumDto.ModuleResponse> getModulesByProgramme(UUID programmeId) {
        CurriculumVersion version = versionRepository.findByProgrammeIdAndStatus(programmeId, "PUBLISHED")
                .or(() -> versionRepository.findByProgrammeId(programmeId).stream().findFirst())
                .orElseThrow(() -> new ResourceNotFoundException("No curriculum version found for programme id: " + programmeId));

        return moduleRepository.findByCurriculumVersionIdOrderByDayNumberAsc(version.getId()).stream()
                .map(this::mapModuleToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CurriculumDto.ModuleResponse getModuleById(UUID moduleId) {
        CurriculumModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));
        return mapModuleToResponse(module);
    }

    @Transactional
    public CurriculumDto.ModuleResponse addModule(UUID versionId, CurriculumDto.CreateModuleRequest request) {
        CurriculumVersion version = versionRepository.findById(versionId)
                .orElseThrow(() -> new ResourceNotFoundException("Curriculum version not found with id: " + versionId));

        CurriculumModule module = CurriculumModule.builder()
                .curriculumVersion(version)
                .dayNumber(request.dayNumber())
                .title(request.title())
                .durationHours(request.durationHours())
                .objectives(request.objectives())
                .teachingNotes(request.teachingNotes())
                .build();

        return mapModuleToResponse(moduleRepository.save(module));
    }

    @Transactional
    public CurriculumDto.VersionResponse publishCurriculum(UUID versionId) {
        CurriculumVersion version = versionRepository.findById(versionId)
                .orElseThrow(() -> new ResourceNotFoundException("Curriculum version not found with id: " + versionId));

        version.setStatus("PUBLISHED");
        version.setPublishedAt(LocalDateTime.now());
        CurriculumVersion saved = versionRepository.save(version);

        return mapVersionToResponse(saved);
    }

    public CurriculumDto.ModuleResponse mapModuleToResponse(CurriculumModule m) {
        List<CurriculumDto.TopicResponse> topics = m.getTopics() != null
                ? m.getTopics().stream().map(t -> new CurriculumDto.TopicResponse(t.getId(), t.getTopicName(), t.getDescription(), t.getSortOrder())).collect(Collectors.toList())
                : List.of();

        List<CurriculumDto.ActivityResponse> activities = m.getActivities() != null
                ? m.getActivities().stream().map(a -> new CurriculumDto.ActivityResponse(a.getId(), a.getActivityName(), a.getDescription(), a.getSortOrder())).collect(Collectors.toList())
                : List.of();

        List<CurriculumDto.MaterialResponse> materials = m.getMaterials() != null
                ? m.getMaterials().stream().map(mat -> new CurriculumDto.MaterialResponse(mat.getId(), mat.getTitle(), mat.getFileName(), mat.getFileType(), mat.getFileSize())).collect(Collectors.toList())
                : List.of();

        return new CurriculumDto.ModuleResponse(
                m.getId(),
                m.getCurriculumVersion().getId(),
                m.getDayNumber(),
                m.getTitle(),
                m.getDurationHours(),
                m.getObjectives(),
                m.getTeachingNotes(),
                topics,
                activities,
                materials
        );
    }

    public CurriculumDto.VersionResponse mapVersionToResponse(CurriculumVersion v) {
        List<CurriculumDto.ModuleResponse> modules = v.getModules() != null
                ? v.getModules().stream().map(this::mapModuleToResponse).collect(Collectors.toList())
                : List.of();

        return new CurriculumDto.VersionResponse(
                v.getId(),
                v.getProgramme().getId(),
                v.getVersionNumber(),
                v.getStatus(),
                v.getPublishedAt(),
                modules
        );
    }
}
