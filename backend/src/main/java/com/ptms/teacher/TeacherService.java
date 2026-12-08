package com.ptms.teacher;

import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.DuplicateResourceException;
import com.ptms.timetable.SessionTeacherAssignmentRepository;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.user.Role;
import com.ptms.user.RoleRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import com.ptms.user.UserRole;
import com.ptms.user.UserRoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TeacherService {

    private final TeacherRepository teacherRepository;
    private final TeacherAvailabilityRepository availabilityRepository;
    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionTeacherAssignmentRepository sessionAssignmentRepository;
    private final BatchEnrolmentRepository enrolmentRepository;

    @Transactional(readOnly = true)
    public Page<TeacherDto.Response> getAllTeachers(Pageable pageable) {
        return teacherRepository.findAll(pageable).map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<TeacherDto.RosterStudent> studentsForTrainer(UUID userId) {
        Teacher teacher = teacherRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        LinkedHashMap<UUID, TeacherDto.RosterStudent> students = new LinkedHashMap<>();
        sessionAssignmentRepository.findByTeacherId(teacher.getId()).forEach(assignment -> {
            var batch = assignment.getSession().getBatch();
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                var student = enrolment.getStudent();
                students.putIfAbsent(student.getId(), new TeacherDto.RosterStudent(
                        student.getId(),
                        student.getRegisterNumber(),
                        student.getUser().getFullName(),
                        student.getUser().getEmail(),
                        student.getDepartment(),
                        student.getYearOfStudy(),
                        batch.getBatchName(),
                        student.getStatus()
                ));
            });
        });
        return List.copyOf(students.values());
    }

    @Transactional(readOnly = true)
    public TeacherDto.Response getTeacherById(UUID id) {
        Teacher teacher = teacherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + id));
        return mapToResponse(teacher);
    }

    @Transactional(readOnly = true)
    public TeacherDto.Response getTeacherByUserId(UUID userId) {
        Teacher teacher = teacherRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found for user id: " + userId));
        return mapToResponse(teacher);
    }

    @Transactional
    public TeacherDto.Response createTeacher(TeacherDto.CreateRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("User already exists with email: " + request.email());
        }

        User user = User.builder()
                .email(request.email())
                .passwordHash(passwordEncoder.encode("Teacher@123"))
                .fullName(request.fullName())
                .phone(request.phone())
                .status("ACTIVE")
                .emailVerified(true)
                .build();
        user = userRepository.save(user);

        Role teacherRole = roleRepository.findByRoleName("TEACHER")
                .orElseThrow(() -> new ResourceNotFoundException("TEACHER role not found"));

        UserRole userRole = UserRole.builder()
                .user(user)
                .role(teacherRole)
                .build();
        userRoleRepository.save(userRole);
        user.getUserRoles().add(userRole);

        Teacher teacher = Teacher.builder()
                .user(user)
                .qualification(request.qualification())
                .experienceYears(request.experienceYears())
                .specialization(request.specialization())
                .status("ACTIVE")
                .build();

        return mapToResponse(teacherRepository.save(teacher));
    }

    @Transactional
    public TeacherDto.Response updateTeacher(UUID id, TeacherDto.UpdateRequest request) {
        Teacher teacher = teacherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + id));

        if (request.fullName() != null) teacher.getUser().setFullName(request.fullName());
        if (request.phone() != null) teacher.getUser().setPhone(request.phone());
        if (request.qualification() != null) teacher.setQualification(request.qualification());
        if (request.experienceYears() != null) teacher.setExperienceYears(request.experienceYears());
        if (request.specialization() != null) teacher.setSpecialization(request.specialization());
        if (request.status() != null) {
            teacher.setStatus(request.status());
            teacher.getUser().setStatus(request.status());
        }

        userRepository.save(teacher.getUser());
        return mapToResponse(teacherRepository.save(teacher));
    }

    @Transactional
    public TeacherDto.AvailabilityResponse addAvailability(UUID teacherId, TeacherDto.AvailabilityRequest request) {
        Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found with id: " + teacherId));
        if (request.endTime() == null || request.startTime() == null || !request.endTime().isAfter(request.startTime())) {
            throw new BusinessException("End time must be after the start time");
        }

        TeacherAvailability availability = TeacherAvailability.builder()
                .teacher(teacher)
                .availableDate(request.availableDate())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status(request.status() != null ? request.status() : "AVAILABLE")
                .build();

        TeacherAvailability saved = availabilityRepository.save(availability);
        return new TeacherDto.AvailabilityResponse(
                saved.getId(), saved.getTeacher().getId(), saved.getAvailableDate(),
                saved.getStartTime(), saved.getEndTime(), saved.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public List<TeacherDto.AvailabilityResponse> getTeacherAvailability(UUID teacherId) {
        return availabilityRepository.findByTeacherId(teacherId).stream()
                .map(ta -> new TeacherDto.AvailabilityResponse(
                        ta.getId(), ta.getTeacher().getId(), ta.getAvailableDate(),
                        ta.getStartTime(), ta.getEndTime(), ta.getStatus()
                ))
                .collect(Collectors.toList());
    }

    public TeacherDto.Response mapToResponse(Teacher teacher) {
        return new TeacherDto.Response(
                teacher.getId(),
                teacher.getUser().getId(),
                teacher.getUser().getFullName(),
                teacher.getUser().getEmail(),
                teacher.getUser().getPhone(),
                teacher.getQualification(),
                teacher.getExperienceYears(),
                teacher.getSpecialization(),
                teacher.getStatus(),
                teacher.getCreatedAt()
        );
    }
}
