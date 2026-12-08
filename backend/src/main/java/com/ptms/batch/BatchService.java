package com.ptms.batch;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.DuplicateResourceException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class BatchService {

    private final BatchRepository batchRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final BatchTransferHistoryRepository transferRepository;
    private final ProgrammeRepository programmeRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Page<BatchDto.Response> getBatches(UUID programmeId, Pageable pageable, Set<UUID> allowed) {
        List<Batch> batches = programmeId != null ? batchRepository.findByProgrammeId(programmeId) : batchRepository.findAll();
        List<BatchDto.Response> visible = batches.stream()
                .filter(batch -> allowed == null || allowed.contains(batch.getId()))
                .map(this::mapToResponse)
                .toList();
        int start = (int) Math.min(pageable.getOffset(), visible.size());
        int end = Math.min(start + pageable.getPageSize(), visible.size());
        return new PageImpl<>(visible.subList(start, end), pageable, visible.size());
    }

    @Transactional(readOnly = true)
    public BatchDto.Response getBatchById(UUID id, Set<UUID> allowed) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));
        if (allowed != null && !allowed.contains(batch.getId())) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        return mapToResponse(batch);
    }

    @Transactional
    public BatchDto.Response createBatch(BatchDto.CreateRequest request) {
        Programme programme = programmeRepository.findById(request.programmeId())
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + request.programmeId()));

        if (batchRepository.existsByProgrammeIdAndBatchName(request.programmeId(), request.batchName())) {
            throw new DuplicateResourceException("Batch already exists with name: " + request.batchName());
        }

        Batch batch = Batch.builder()
                .programme(programme)
                .batchName(request.batchName())
                .capacity(request.capacity() != null ? request.capacity() : 40)
                .status("ACTIVE")
                .build();

        return mapToResponse(batchRepository.save(batch));
    }

    @Transactional
    public List<BatchDto.Response> generateBatches(BatchDto.GenerateRequest request) {
        Programme programme = programmeRepository.findById(request.programmeId())
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + request.programmeId()));

        int count = request.numberOfBatches() != null ? request.numberOfBatches() : 10;
        int capacity = request.capacityPerBatch() != null ? request.capacityPerBatch() : 40;
        String prefix = request.namingPrefix() != null ? request.namingPrefix().trim() : "";

        List<Batch> createdBatches = new ArrayList<>();

        for (int i = 0; i < count; i++) {
            char letter = (char) ('A' + i);
            String name = prefix.isEmpty() ? "Batch " + letter : prefix + " " + letter;

            if (!batchRepository.existsByProgrammeIdAndBatchName(programme.getId(), name)) {
                Batch b = Batch.builder()
                        .programme(programme)
                        .batchName(name)
                        .capacity(capacity)
                        .status("ACTIVE")
                        .build();
                createdBatches.add(batchRepository.save(b));
            }
        }

        return createdBatches.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public int allocateStudents(BatchDto.AllocateRequest request) {
        Batch batch = batchRepository.findById(request.batchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.batchId()));

        long currentCount = enrolmentRepository.countActiveEnrolments(batch.getId());
        int availableSlots = batch.getCapacity() - (int) currentCount;

        if (availableSlots <= 0) {
            throw new BusinessException("Batch is already at full capacity (" + batch.getCapacity() + ")");
        }

        int allocated = 0;
        for (UUID studentId : request.studentIds()) {
            if (allocated >= availableSlots) break;

            Student student = studentRepository.findById(studentId).orElse(null);
            if (student == null) continue;

            // Check if already actively enrolled in this programme
            if (enrolmentRepository.findByStudentIdAndStatus(studentId, "ACTIVE").isPresent()) {
                continue; // Skip duplicate active enrolment
            }

            BatchEnrolment enrolment = BatchEnrolment.builder()
                    .batch(batch)
                    .student(student)
                    .enrolledAt(LocalDateTime.now())
                    .status("ACTIVE")
                    .build();

            enrolmentRepository.save(enrolment);
            allocated++;
        }

        return allocated;
    }

    @Transactional
    public void transferStudent(BatchDto.TransferRequest request, UUID changedByUserId) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + request.studentId()));

        Batch newBatch = batchRepository.findById(request.newBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Target batch not found with id: " + request.newBatchId()));

        long newBatchCount = enrolmentRepository.countActiveEnrolments(newBatch.getId());
        if (newBatchCount >= newBatch.getCapacity()) {
            throw new BusinessException("Target batch is at maximum capacity (" + newBatch.getCapacity() + ")");
        }

        BatchEnrolment currentEnrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE")
                .orElseThrow(() -> new BusinessException("Student does not have an active batch enrolment"));

        Batch oldBatch = currentEnrolment.getBatch();
        if (oldBatch.getId().equals(newBatch.getId())) {
            throw new BusinessException("Student is already enrolled in this batch");
        }

        // Deactivate current enrolment
        currentEnrolment.setStatus("TRANSFERRED");
        currentEnrolment.setEndedAt(LocalDateTime.now());
        enrolmentRepository.save(currentEnrolment);

        // Create new enrolment
        BatchEnrolment newEnrolment = BatchEnrolment.builder()
                .batch(newBatch)
                .student(student)
                .enrolledAt(LocalDateTime.now())
                .status("ACTIVE")
                .build();
        BatchEnrolment savedEnrolment = enrolmentRepository.save(newEnrolment);

        // Record history
        User changedBy = changedByUserId != null ? userRepository.findById(changedByUserId).orElse(null) : null;
        BatchTransferHistory history = BatchTransferHistory.builder()
                .enrolment(savedEnrolment)
                .oldBatch(oldBatch)
                .newBatch(newBatch)
                .reason(request.reason())
                .effectiveDate(LocalDate.now())
                .changedBy(changedBy)
                .build();
        transferRepository.save(history);
    }

    @Transactional(readOnly = true)
    public List<BatchDto.EnrolmentResponse> getBatchStudents(UUID batchId, Set<UUID> allowed) {
        if (allowed != null && !allowed.contains(batchId)) {
            throw new BusinessException("That record is outside the batches you can access");
        }
        return enrolmentRepository.findActiveWithStudentByBatchId(batchId).stream()
                .map(be -> new BatchDto.EnrolmentResponse(
                        be.getId(),
                        be.getStudent().getId(),
                        be.getStudent().getRegisterNumber(),
                        be.getStudent().getUser().getFullName(),
                        be.getStudent().getUser().getEmail(),
                        be.getStudent().getDepartment(),
                        be.getStudent().getYearOfStudy(),
                        be.getStudent().getSection(),
                        be.getEnrolledAt()
                ))
                .collect(Collectors.toList());
    }

    public BatchDto.Response mapToResponse(Batch batch) {
        long enrolledCount = enrolmentRepository.countActiveEnrolments(batch.getId());
        int vacancy = Math.max(0, batch.getCapacity() - (int) enrolledCount);

        return new BatchDto.Response(
                batch.getId(),
                batch.getProgramme().getId(),
                batch.getProgramme().getName(),
                batch.getBatchName(),
                batch.getCapacity(),
                enrolledCount,
                vacancy,
                batch.getStatus(),
                batch.getCreatedAt()
        );
    }
}
