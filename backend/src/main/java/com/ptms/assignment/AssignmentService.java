package com.ptms.assignment;

import com.ptms.batch.Batch;
import com.ptms.batch.BatchRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.curriculum.CurriculumModule;
import com.ptms.curriculum.CurriculumModuleRepository;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final CurriculumModuleRepository moduleRepository;
    private final BatchRepository batchRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Page<AssignmentDto.Response> getAssignments(Pageable pageable) {
        return assignmentRepository.findAll(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public AssignmentDto.Response getAssignmentById(UUID id) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        return mapToResponse(assignment);
    }

    @Transactional
    public AssignmentDto.Response createAssignment(AssignmentDto.CreateRequest request, UUID userId) {
        CurriculumModule module = null;
        if (request.moduleId() != null) {
            module = moduleRepository.findById(request.moduleId()).orElse(null);
        }

        Batch batch = null;
        if (request.batchId() != null) {
            batch = batchRepository.findById(request.batchId()).orElse(null);
        }

        User user = userId != null ? userRepository.findById(userId).orElse(null) : null;

        Assignment assignment = Assignment.builder()
                .module(module)
                .batch(batch)
                .title(request.title())
                .description(request.description())
                .instructions(request.instructions())
                .dueAt(request.dueAt())
                .allowResubmission(Boolean.TRUE.equals(request.allowResubmission()))
                .status("PUBLISHED")
                .createdByUser(user)
                .build();

        return mapToResponse(assignmentRepository.save(assignment));
    }

    @Transactional
    public AssignmentDto.SubmissionResponse submitAssignment(AssignmentDto.SubmitRequest request, UUID studentUserId) {
        Assignment assignment = assignmentRepository.findById(request.assignmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + request.assignmentId()));

        Student student = studentRepository.findByUserId(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found for user: " + studentUserId));

        AssignmentSubmission submission = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), student.getId())
                .orElseGet(() -> AssignmentSubmission.builder()
                        .assignment(assignment)
                        .student(student)
                        .build());

        if (submission.getId() != null && !Boolean.TRUE.equals(assignment.getAllowResubmission())) {
            throw new BusinessException("Resubmission is not permitted for this assignment");
        }

        submission.setContent(request.content());
        submission.setFileName(request.fileName());
        submission.setStorageKey(request.storageKey());
        submission.setSubmittedAt(LocalDateTime.now());
        submission.setStatus("SUBMITTED");

        return mapSubmissionToResponse(submissionRepository.save(submission));
    }

    @Transactional
    public AssignmentDto.SubmissionResponse evaluateSubmission(UUID submissionId, AssignmentDto.EvaluateRequest request, UUID evaluatorUserId) {
        AssignmentSubmission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));

        User evaluator = evaluatorUserId != null ? userRepository.findById(evaluatorUserId).orElse(null) : null;

        submission.setMarks(request.marks());
        submission.setTeacherComments(request.teacherComments());
        submission.setEvaluatedBy(evaluator);
        submission.setEvaluatedAt(LocalDateTime.now());
        submission.setStatus("EVALUATED");

        return mapSubmissionToResponse(submissionRepository.save(submission));
    }

    @Transactional(readOnly = true)
    public List<AssignmentDto.SubmissionResponse> getSubmissionsByAssignment(UUID assignmentId) {
        return submissionRepository.findByAssignmentId(assignmentId).stream()
                .map(this::mapSubmissionToResponse)
                .collect(Collectors.toList());
    }

    public AssignmentDto.Response mapToResponse(Assignment a) {
        int submissionCount = a.getSubmissions() != null ? a.getSubmissions().size() : 0;
        return new AssignmentDto.Response(
                a.getId(),
                a.getModule() != null ? a.getModule().getId() : null,
                a.getModule() != null ? a.getModule().getTitle() : null,
                a.getBatch() != null ? a.getBatch().getId() : null,
                a.getBatch() != null ? a.getBatch().getBatchName() : null,
                a.getTitle(),
                a.getDescription(),
                a.getInstructions(),
                a.getDueAt(),
                a.getAllowResubmission(),
                a.getStatus(),
                submissionCount,
                a.getCreatedAt()
        );
    }

    public AssignmentDto.SubmissionResponse mapSubmissionToResponse(AssignmentSubmission s) {
        return new AssignmentDto.SubmissionResponse(
                s.getId(),
                s.getAssignment().getId(),
                s.getAssignment().getTitle(),
                s.getStudent().getId(),
                s.getStudent().getUser().getFullName(),
                s.getStudent().getRegisterNumber(),
                s.getContent(),
                s.getFileName(),
                s.getSubmittedAt(),
                s.getStatus(),
                s.getMarks(),
                s.getTeacherComments(),
                s.getEvaluatedBy() != null ? s.getEvaluatedBy().getFullName() : null,
                s.getEvaluatedAt()
        );
    }
}
