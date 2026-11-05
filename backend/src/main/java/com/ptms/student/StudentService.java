package com.ptms.student;

import com.opencsv.CSVReader;
import com.ptms.college.College;
import com.ptms.college.CollegeRepository;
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
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public Page<StudentDto.Response> getStudents(UUID collegeId, String department, Integer year, String search, Pageable pageable) {
        if (collegeId == null) {
            return studentRepository.findAll(pageable).map(this::mapToResponse);
        }
        return studentRepository.findWithFilters(collegeId, department, year, search, pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public StudentDto.Response getStudentById(UUID id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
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

    @Transactional
    public StudentDto.ImportResult importStudents(UUID collegeId, MultipartFile file) {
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

        return new StudentDto.ImportResult(rows.size(), created, skipped, failed, failedRows);
    }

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
                null,
                student.getCreatedAt()
        );
    }
}
