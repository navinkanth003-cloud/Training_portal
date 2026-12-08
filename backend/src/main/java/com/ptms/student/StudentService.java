package com.ptms.student;

import com.opencsv.CSVReader;
import com.ptms.assessment.AssessmentAttemptRepository;
import com.ptms.assessment.StudentEvaluationRepository;
import com.ptms.audit.AuditService;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.college.College;
import com.ptms.college.CollegeRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.DuplicateResourceException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.user.Role;
import com.ptms.user.RoleRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import com.ptms.user.UserRole;
import com.ptms.user.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final CollegeRepository collegeRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final StudentEvaluationRepository evaluationRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AuditService auditService;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public StudentDto.MeResponse getCurrentStudent(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
        return new StudentDto.MeResponse(
                student.getId(),
                student.getRegisterNumber(),
                student.getUser().getFullName(),
                student.getUser().getEmail(),
                student.getUser().getPhone(),
                student.getDepartment(),
                student.getYearOfStudy(),
                student.getSection(),
                enrolment.map(item -> item.getBatch().getId()).orElse(null),
                enrolment.map(item -> item.getBatch().getBatchName()).orElse(null),
                enrolment.map(item -> item.getBatch().getProgramme().getName()).orElse(null)
        );
    }

    @Transactional(readOnly = true)
    public Page<StudentDto.Response> getStudents(UUID collegeId, String department, Integer year, String search, Pageable pageable, Set<UUID> allowed) {
        if (allowed != null) {
            java.util.LinkedHashMap<UUID, StudentDto.Response> rows = new java.util.LinkedHashMap<>();
            for (UUID batchId : allowed) {
                enrolmentRepository.findActiveWithStudentByBatchId(batchId).forEach(enrolment -> {
                    Student student = enrolment.getStudent();
                    String query = search == null ? "" : search.trim().toLowerCase();
                    boolean matchesSearch = query.isEmpty()
                            || student.getUser().getFullName().toLowerCase().contains(query)
                            || student.getRegisterNumber().toLowerCase().contains(query)
                            || student.getUser().getEmail().toLowerCase().contains(query);
                    boolean matchesDepartment = department == null || department.isBlank() || department.equals(student.getDepartment());
                    boolean matchesYear = year == null || year.equals(student.getYearOfStudy());
                    if (matchesSearch && matchesDepartment && matchesYear) {
                        rows.putIfAbsent(student.getId(), mapToResponse(student));
                    }
                });
            }
            List<StudentDto.Response> visible = new ArrayList<>(rows.values());
            int start = (int) Math.min(pageable.getOffset(), visible.size());
            int end = Math.min(start + pageable.getPageSize(), visible.size());
            return new PageImpl<>(visible.subList(start, end), pageable, visible.size());
        }
        if (collegeId == null) {
            return studentRepository.findAll(pageable).map(this::mapToResponse);
        }
        return studentRepository.findWithFilters(collegeId, department, year, search, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public StudentDto.Response getStudentById(UUID id, Set<UUID> allowed) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
        if (allowed != null) {
            var enrolment = enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE");
            if (enrolment.isEmpty() || !allowed.contains(enrolment.get().getBatch().getId())) {
                throw new BusinessException("That record is outside the batches you can access");
            }
        }
        return mapToResponse(student);
    }

    @Transactional
    public StudentDto.Response createStudent(StudentDto.CreateRequest request) {
        College college = collegeRepository.findById(request.collegeId())
                .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + request.collegeId()));

        if (studentRepository.existsByCollegeIdAndRegisterNumber(request.collegeId(), request.registerNumber())) {
            throw new DuplicateResourceException("Student already exists with register number: " + request.registerNumber());
        }

        if (userRepository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("User already exists with email: " + request.email());
        }

        User user = User.builder()
                .email(request.email())
                .passwordHash(passwordEncoder.encode("Student@123"))
                .fullName(request.fullName())
                .phone(request.phone())
                .status("ACTIVE")
                .emailVerified(true)
                .build();
        user = userRepository.save(user);

        Role studentRole = roleRepository.findByRoleName("STUDENT")
                .orElseThrow(() -> new ResourceNotFoundException("STUDENT role not found"));

        UserRole userRole = UserRole.builder()
                .user(user)
                .role(studentRole)
                .college(college)
                .build();
        userRoleRepository.save(userRole);
        user.getUserRoles().add(userRole);

        Student student = Student.builder()
                .user(user)
                .college(college)
                .registerNumber(request.registerNumber())
                .department(request.department())
                .yearOfStudy(request.yearOfStudy())
                .section(request.section())
                .status("ACTIVE")
                .build();

        return mapToResponse(studentRepository.save(student));
    }

    @Transactional
    public StudentDto.Response updateStudent(UUID id, StudentDto.UpdateRequest request) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        if (request.fullName() != null) student.getUser().setFullName(request.fullName());
        if (request.phone() != null) student.getUser().setPhone(request.phone());
        if (request.department() != null) student.setDepartment(request.department());
        if (request.yearOfStudy() != null) student.setYearOfStudy(request.yearOfStudy());
        if (request.section() != null) student.setSection(request.section());
        if (request.status() != null) {
            student.setStatus(request.status());
            student.getUser().setStatus(request.status());
        }

        userRepository.save(student.getUser());
        return mapToResponse(studentRepository.save(student));
    }

    @Transactional(readOnly = true)
    public StudentDto.ImportPreview previewImport(UUID collegeId, MultipartFile file) {
        collegeRepository.findById(collegeId)
                .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + collegeId));
        List<StudentDto.ImportRow> classified = classify(collegeId, parseFile(file));
        int ready = (int) classified.stream().filter(StudentDto.ImportRow::valid).count();
        int duplicates = (int) classified.stream().filter(row -> row.errorMessage() != null && row.errorMessage().startsWith("Duplicate")).count();
        int invalid = classified.size() - ready - duplicates;
        return new StudentDto.ImportPreview(classified.size(), ready, duplicates, invalid, classified);
    }

    @Transactional
    public StudentDto.ImportResult importStudents(UUID collegeId, MultipartFile file, UUID actorId) {
        College college = collegeRepository.findById(collegeId)
                .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + collegeId));

        Role studentRole = roleRepository.findByRoleName("STUDENT")
                .orElseThrow(() -> new ResourceNotFoundException("STUDENT role not found"));

        List<StudentDto.ImportRow> rows = parseFile(file);
        int created = 0;
        int skipped = 0;
        int failed = 0;
        List<StudentDto.ImportRow> failedRows = new ArrayList<>();

        for (StudentDto.ImportRow row : rows) {
            if (!row.valid()) {
                failed++;
                failedRows.add(row);
                continue;
            }

            if (studentRepository.existsByCollegeIdAndRegisterNumber(collegeId, row.registerNumber())) {
                skipped++;
                continue;
            }

            if (userRepository.existsByEmail(row.email())) {
                skipped++;
                continue;
            }

            try {
                User user = User.builder()
                        .email(row.email())
                        .passwordHash(passwordEncoder.encode("Student@123"))
                        .fullName(row.fullName())
                        .phone(row.phone())
                        .status("ACTIVE")
                        .emailVerified(true)
                        .build();
                user = userRepository.save(user);

                UserRole userRole = UserRole.builder()
                        .user(user)
                        .role(studentRole)
                        .college(college)
                        .build();
                userRoleRepository.save(userRole);

                Student student = Student.builder()
                        .user(user)
                        .college(college)
                        .registerNumber(row.registerNumber())
                        .department(row.department())
                        .yearOfStudy(row.yearOfStudy())
                        .section(row.section())
                        .status("ACTIVE")
                        .build();
                studentRepository.save(student);
                created++;
            } catch (Exception e) {
                log.error("Failed to import student at row {}: {}", row.rowNumber(), e.getMessage());
                failed++;
                failedRows.add(new StudentDto.ImportRow(
                        row.rowNumber(), row.registerNumber(), row.fullName(), row.email(), row.phone(),
                        row.department(), row.yearOfStudy(), row.section(), false, e.getMessage()
                ));
            }
        }

        auditService.record(actorId, "STUDENTS_IMPORTED", "COLLEGE", collegeId,
                "Created " + created + ", skipped " + skipped + ", failed " + failed);
        return new StudentDto.ImportResult(rows.size(), created, skipped, failed, failedRows);
    }

    private List<StudentDto.ImportRow> classify(UUID collegeId, List<StudentDto.ImportRow> rows) {
        List<StudentDto.ImportRow> classified = new ArrayList<>();
        for (StudentDto.ImportRow row : rows) {
            if (!row.valid()) {
                classified.add(row);
                continue;
            }
            if (studentRepository.existsByCollegeIdAndRegisterNumber(collegeId, row.registerNumber())
                    || userRepository.existsByEmail(row.email())) {
                classified.add(new StudentDto.ImportRow(row.rowNumber(), row.registerNumber(), row.fullName(), row.email(), row.phone(),
                        row.department(), row.yearOfStudy(), row.section(), false, "Duplicate register number or email"));
                continue;
            }
            classified.add(row);
        }
        return classified;
    }

    @Transactional(readOnly = true)
    public List<SkillScore> skillsForCurrentStudent(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        java.util.Map<String, SkillScore> latest = new java.util.LinkedHashMap<>();
        evaluationRepository.findByStudentId(student.getId()).forEach(evaluation -> {
            String skill = evaluation.getCriterion() != null ? evaluation.getCriterion().getCriterionName() : "Trainer score";
            latest.put(skill, new SkillScore(skill, evaluation.getScore(), evaluation.getMaxScore(), evaluation.getComments()));
        });
        return List.copyOf(latest.values());
    }

    public record SkillScore(String skill, java.math.BigDecimal score, java.math.BigDecimal maxScore, String comments) {}

    @Transactional(readOnly = true)
    public Comparison comparisonForCurrentStudent(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        com.ptms.assessment.AssessmentAttempt preAttempt = null;
        com.ptms.assessment.AssessmentAttempt postAttempt = null;
        for (var attempt : attemptRepository.findByStudentId(student.getId())) {
            if (attempt.getTotalScore() == null || attempt.getTemplate() == null) continue;
            String type = attempt.getTemplate().getAssessmentType();
            if ("PRE_TRAINING".equals(type) && laterAttempt(attempt, preAttempt)) {
                preAttempt = attempt;
            } else if ("POST_TRAINING".equals(type) && laterAttempt(attempt, postAttempt)) {
                postAttempt = attempt;
            }
        }
        return new Comparison(
                preAttempt == null ? null : preAttempt.getTemplate().getTitle(),
                preAttempt == null ? null : preAttempt.getTotalScore(),
                preAttempt == null || preAttempt.getTemplate() == null ? null : preAttempt.getTemplate().getMaxMarks(),
                postAttempt == null ? null : postAttempt.getTemplate().getTitle(),
                postAttempt == null ? null : postAttempt.getTotalScore(),
                postAttempt == null || postAttempt.getTemplate() == null ? null : postAttempt.getTemplate().getMaxMarks(),
                graderName(preAttempt),
                graderName(postAttempt)
        );
    }

    private boolean laterAttempt(com.ptms.assessment.AssessmentAttempt candidate, com.ptms.assessment.AssessmentAttempt current) {
        if (current == null) return true;
        java.time.LocalDateTime candidateAt = candidate.getCompletedAt() != null ? candidate.getCompletedAt() : candidate.getCreatedAt();
        java.time.LocalDateTime currentAt = current.getCompletedAt() != null ? current.getCompletedAt() : current.getCreatedAt();
        if (candidateAt == null) return false;
        if (currentAt == null) return true;
        return !candidateAt.isBefore(currentAt);
    }

    private String graderName(com.ptms.assessment.AssessmentAttempt attempt) {
        if (attempt == null || attempt.getEvaluatedBy() == null) return null;
        return attempt.getEvaluatedBy().getFullName();
    }

    public record Comparison(
            String preTitle,
            java.math.BigDecimal preScore,
            java.math.BigDecimal preMax,
            String postTitle,
            java.math.BigDecimal postScore,
            java.math.BigDecimal postMax,
            String preGradedBy,
            String postGradedBy
    ) {}


    private List<StudentDto.ImportRow> parseFile(MultipartFile file) {
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        if (filename.endsWith(".csv")) {
            return parseCsv(file);
        } else if (filename.endsWith(".xlsx") || filename.endsWith(".xls")) {
            return parseExcel(file);
        } else {
            throw new IllegalArgumentException("Unsupported file format. Please upload CSV or Excel (.xlsx)");
        }
    }

    private List<StudentDto.ImportRow> parseCsv(MultipartFile file) {
        List<StudentDto.ImportRow> rows = new ArrayList<>();
        try (CSVReader reader = new CSVReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            List<String[]> allData = reader.readAll();
            if (allData.isEmpty()) return rows;

            // Header line skipped
            for (int i = 1; i < allData.size(); i++) {
                String[] line = allData.get(i);
                if (line.length < 3) continue;

                String regNo = line.length > 0 ? line[0].trim() : "";
                String name = line.length > 1 ? line[1].trim() : "";
                String email = line.length > 2 ? line[2].trim() : "";
                String phone = line.length > 3 ? line[3].trim() : null;
                String dept = line.length > 4 ? line[4].trim() : null;
                Integer year = null;
                if (line.length > 5 && !line[5].trim().isEmpty()) {
                    try { year = Integer.parseInt(line[5].trim()); } catch (NumberFormatException ignored) {}
                }
                String section = line.length > 6 ? line[6].trim() : null;

                boolean valid = !regNo.isEmpty() && !name.isEmpty() && !email.isEmpty() && email.contains("@");
                String error = valid ? null : "Missing or invalid required fields (Register Number, Name, Email)";

                rows.add(new StudentDto.ImportRow(i + 1, regNo, name, email, phone, dept, year, section, valid, error));
            }
        } catch (Exception e) {
            log.error("Error reading CSV file", e);
            throw new RuntimeException("Error reading CSV file: " + e.getMessage());
        }
        return rows;
    }

    private List<StudentDto.ImportRow> parseExcel(MultipartFile file) {
        List<StudentDto.ImportRow> rows = new ArrayList<>();
        try (InputStream is = file.getInputStream(); Workbook workbook = new XSSFWorkbook(is)) {
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null) continue;

                String regNo = formatter.formatCellValue(row.getCell(0)).trim();
                String name = formatter.formatCellValue(row.getCell(1)).trim();
                String email = formatter.formatCellValue(row.getCell(2)).trim();
                String phone = formatter.formatCellValue(row.getCell(3)).trim();
                String dept = formatter.formatCellValue(row.getCell(4)).trim();
                String yearStr = formatter.formatCellValue(row.getCell(5)).trim();
                String section = formatter.formatCellValue(row.getCell(6)).trim();

                if (regNo.isEmpty() && name.isEmpty() && email.isEmpty()) continue;

                Integer year = null;
                if (!yearStr.isEmpty()) {
                    try { year = (int) Double.parseDouble(yearStr); } catch (Exception ignored) {}
                }

                boolean valid = !regNo.isEmpty() && !name.isEmpty() && !email.isEmpty() && email.contains("@");
                String error = valid ? null : "Missing or invalid required fields (Register Number, Name, Email)";

                rows.add(new StudentDto.ImportRow(i + 1, regNo, name, email, phone, dept, year, section, valid, error));
            }
        } catch (Exception e) {
            log.error("Error reading Excel file", e);
            throw new RuntimeException("Error reading Excel file: " + e.getMessage());
        }
        return rows;
    }

    public StudentDto.Response mapToResponse(Student student) {
        return new StudentDto.Response(
                student.getId(),
                student.getUser().getId(),
                student.getCollege().getId(),
                student.getCollege().getName(),
                student.getRegisterNumber(),
                student.getUser().getFullName(),
                student.getUser().getEmail(),
                student.getUser().getPhone(),
                student.getDepartment(),
                student.getYearOfStudy(),
                student.getSection(),
                student.getStatus(),
                enrolmentRepository.findByStudentIdAndStatus(student.getId(), "ACTIVE")
                        .map(enrolment -> enrolment.getBatch().getBatchName())
                        .orElse(null),
                student.getCreatedAt()
        );
    }
}
