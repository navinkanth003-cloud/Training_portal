package com.ptms.curriculum;

import com.ptms.common.FileStorageService;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.assignment.AssignmentRepository;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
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
    private final LearningMaterialRepository materialRepository;
    private final TrainingSessionRepository sessionRepository;
    private final AssignmentRepository assignmentRepository;
    private final FileStorageService fileStorageService;

    @Transactional(readOnly = true)
    public List<CurriculumDto.ModuleResponse> getModulesByProgramme(UUID programmeId) {
        return versionRepository.currentForProgramme(programmeId)
                .map(version -> moduleRepository.findByCurriculumVersionIdOrderByDayNumberAsc(version.getId()).stream()
                        .map(this::mapModuleToResponse)
                        .collect(Collectors.toList()))
                .orElse(List.of());
    }

    @Transactional
    public CurriculumDto.VersionResponse ensureDraft(UUID programmeId) {
        Programme programme = programmeRepository.findById(programmeId)
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + programmeId));
        CurriculumVersion version = versionRepository.currentForProgramme(programmeId)
                .orElseGet(() -> versionRepository.save(CurriculumVersion.builder()
                        .programme(programme)
                        .versionNumber(1)
                        .status("DRAFT")
                        .build()));
        return mapVersionToResponse(version);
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
    public CurriculumDto.ModuleResponse updateModule(UUID moduleId, CurriculumDto.CreateModuleRequest request) {
        CurriculumModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));
        module.setDayNumber(request.dayNumber());
        module.setTitle(request.title());
        if (request.durationHours() != null) module.setDurationHours(request.durationHours());
        module.setObjectives(request.objectives());
        module.setTeachingNotes(request.teachingNotes());
        return mapModuleToResponse(moduleRepository.save(module));
    }

    @Transactional
    public void deleteModule(UUID moduleId) {
        CurriculumModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));
        if (!sessionRepository.findByModuleId(moduleId).isEmpty()) {
            throw new BusinessException("This day is already on a timetable. Move those sessions before deleting it.");
        }
        if (!assignmentRepository.findByModuleId(moduleId).isEmpty()) {
            throw new BusinessException("This day still has assignments. Remove those assignments before deleting it.");
        }
        moduleRepository.delete(module);
    }

    @Transactional
    public CurriculumDto.VersionResponse publishCurriculum(UUID versionId) {
        CurriculumVersion version = versionRepository.findById(versionId)
                .orElseThrow(() -> new ResourceNotFoundException("Curriculum version not found with id: " + versionId));

        versionRepository.findByProgrammeIdAndStatusOrderByVersionNumberDesc(version.getProgramme().getId(), "PUBLISHED")
                .stream()
                .filter(existing -> !existing.getId().equals(version.getId()))
                .forEach(existing -> existing.setStatus("ARCHIVED"));
        version.setStatus("PUBLISHED");
        version.setPublishedAt(LocalDateTime.now());
        CurriculumVersion saved = versionRepository.save(version);

        return mapVersionToResponse(saved);
    }

    @Transactional
    public CurriculumDto.MaterialResponse addMaterial(UUID moduleId, String title, MultipartFile file) {
        CurriculumModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));
        FileStorageService.Stored stored = fileStorageService.save(file, "materials");
        LearningMaterial saved = materialRepository.save(LearningMaterial.builder()
                .module(module)
                .title(title == null || title.isBlank() ? stored.fileName() : title.trim())
                .fileName(stored.fileName())
                .storageKey(stored.storageKey())
                .fileType(stored.fileType())
                .fileSize(stored.fileSize())
                .build());
        return mapMaterial(saved);
    }

    @Transactional
    public CurriculumDto.MaterialResponse addLink(UUID moduleId, String title, String url) {
        if (url == null || !(url.startsWith("http://") || url.startsWith("https://"))) {
            throw new BusinessException("Enter a link that starts with http:// or https://");
        }
        CurriculumModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found with id: " + moduleId));
        LearningMaterial saved = materialRepository.save(LearningMaterial.builder()
                .module(module)
                .title(title == null || title.isBlank() ? url : title.trim())
                .fileName(url)
                .storageKey(url)
                .fileType("LINK")
                .build());
        return mapMaterial(saved);
    }

    @Transactional(readOnly = true)
    public Path materialFile(UUID materialId) {
        LearningMaterial material = materialRepository.findById(materialId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found with id: " + materialId));
        return fileStorageService.resolve(material.getStorageKey());
    }

    private CurriculumDto.MaterialResponse mapMaterial(LearningMaterial material) {
        boolean link = "LINK".equals(material.getFileType());
        return new CurriculumDto.MaterialResponse(
                material.getId(),
                material.getTitle(),
                link ? null : material.getFileName(),
                material.getFileType(),
                material.getFileSize(),
                link ? material.getStorageKey() : null
        );
    }

    public CurriculumDto.ModuleResponse mapModuleToResponse(CurriculumModule m) {
        List<CurriculumDto.TopicResponse> topics = m.getTopics() != null
                ? m.getTopics().stream().map(t -> new CurriculumDto.TopicResponse(t.getId(), t.getTopicName(), t.getDescription(), t.getSortOrder())).collect(Collectors.toList())
                : List.of();

        List<CurriculumDto.ActivityResponse> activities = m.getActivities() != null
                ? m.getActivities().stream().map(a -> new CurriculumDto.ActivityResponse(a.getId(), a.getActivityName(), a.getDescription(), a.getSortOrder())).collect(Collectors.toList())
                : List.of();

        List<CurriculumDto.MaterialResponse> materials = m.getMaterials() != null
                ? m.getMaterials().stream().map(this::mapMaterial).collect(Collectors.toList())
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
