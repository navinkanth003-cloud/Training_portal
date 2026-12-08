package com.ptms.user;

import com.ptms.audit.AuditService;
import com.ptms.college.College;
import com.ptms.college.CollegeRepository;
import com.ptms.common.exception.DuplicateResourceException;
import com.ptms.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserRoleRepository userRoleRepository;
    private final CollegeRepository collegeRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final SecureRandom random = new SecureRandom();

    @Transactional(readOnly = true)
    public Page<UserDto.Response> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(this::mapToResponse);
    }

    @Transactional
    public String issueTemporaryPassword(UUID userId, UUID actorId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        String temporary = "Reset@" + (100000 + random.nextInt(900000));
        user.setPasswordHash(passwordEncoder.encode(temporary));
        userRepository.save(user);
        auditService.record(actorId, "PASSWORD_ISSUED", "USER", userId, "Temporary password issued for " + user.getEmail());
        return temporary;
    }

    @Transactional(readOnly = true)
    public UserDto.Response getUserById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return mapToResponse(user);
    }

    @Transactional
    public UserDto.Response createUser(UserDto.CreateRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("User already exists with email: " + request.email());
        }

        User user = User.builder()
                .email(request.email())
                .passwordHash(passwordEncoder.encode(request.password()))
                .fullName(request.fullName())
                .phone(request.phone())
                .status("ACTIVE")
                .emailVerified(true)
                .build();

        User savedUser = userRepository.save(user);

        if (request.role() != null) {
            String roleName = "COLLEGE_ADMIN".equals(request.role()) ? "VENDOR_ADMIN" : request.role();
            Role role = roleRepository.findByRoleName(roleName)
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + request.role()));

            College college = null;
            if (request.collegeId() != null) {
                college = collegeRepository.findById(request.collegeId())
                        .orElseThrow(() -> new ResourceNotFoundException("College not found with id: " + request.collegeId()));
            }

            UserRole userRole = UserRole.builder()
                    .user(savedUser)
                    .role(role)
                    .college(college)
                    .build();

            userRoleRepository.save(userRole);
            savedUser.getUserRoles().add(userRole);
        }

        return mapToResponse(savedUser);
    }

    @Transactional
    public UserDto.Response updateUser(UUID id, UserDto.UpdateRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (request.fullName() != null) user.setFullName(request.fullName());
        if (request.phone() != null) user.setPhone(request.phone());
        if (request.status() != null) user.setStatus(request.status());

        return mapToResponse(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(UUID id) {
        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("User not found with id: " + id);
        }
        userRepository.deleteById(id);
    }

    public UserDto.Response mapToResponse(User user) {
        List<String> roles = user.getUserRoles() != null
                ? user.getUserRoles().stream().map(ur -> ur.getRole().getRoleName()).collect(Collectors.toList())
                : Collections.emptyList();

        UUID collegeId = user.getUserRoles() != null
                ? user.getUserRoles().stream()
                    .filter(ur -> ur.getCollege() != null)
                    .map(ur -> ur.getCollege().getId())
                    .findFirst().orElse(null)
                : null;

        return new UserDto.Response(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.getStatus(),
                user.getEmailVerified(),
                roles,
                collegeId,
                user.getCreatedAt()
        );
    }
}
