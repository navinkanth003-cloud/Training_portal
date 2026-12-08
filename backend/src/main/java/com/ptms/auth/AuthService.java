package com.ptms.auth;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.UnauthorizedException;
import com.ptms.audit.AuditService;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final UserDetailsService userDetailsService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final AuditService auditService;
    private final SecureRandom random = new SecureRandom();

    public LoginResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        String accessToken = jwtUtil.generateAccessToken(userDetails);
        String refreshToken = jwtUtil.generateRefreshToken(userDetails);

        log.info("User logged in: {}", userDetails.getUsername());

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .userId(userDetails.getUserId())
                .email(userDetails.getUsername())
                .fullName(userDetails.getFullName())
                .collegeId(userDetails.getCollegeId())
                .roles(userDetails.getAuthorities().stream()
                        .map(GrantedAuthority::getAuthority)
                        .collect(Collectors.toList()))
                .build();
    }

    public LoginResponse refreshToken(RefreshTokenRequest request) {
        String refreshToken = request.refreshToken();

        if (!jwtUtil.validateToken(refreshToken)) {
            throw new UnauthorizedException("Invalid or expired refresh token");
        }

        String username = jwtUtil.extractUsername(refreshToken);
        UserDetails userDetails = userDetailsService.loadUserByUsername(username);

        if (!jwtUtil.isTokenValid(refreshToken, userDetails)) {
            throw new UnauthorizedException("Invalid refresh token");
        }

        String newAccessToken = jwtUtil.generateAccessToken(userDetails);
        String newRefreshToken = jwtUtil.generateRefreshToken(userDetails);

        CustomUserDetails customUser = (CustomUserDetails) userDetails;

        return LoginResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .tokenType("Bearer")
                .userId(customUser.getUserId())
                .email(customUser.getUsername())
                .fullName(customUser.getFullName())
                .collegeId(customUser.getCollegeId())
                .roles(customUser.getAuthorities().stream()
                        .map(GrantedAuthority::getAuthority)
                        .collect(Collectors.toList()))
                .build();
    }

    public LoginResponse currentUser(CustomUserDetails userDetails) {
        if (userDetails == null) {
            throw new UnauthorizedException("Not authenticated");
        }
        return LoginResponse.builder()
                .tokenType("Bearer")
                .userId(userDetails.getUserId())
                .email(userDetails.getUsername())
                .fullName(userDetails.getFullName())
                .collegeId(userDetails.getCollegeId())
                .roles(userDetails.getAuthorities().stream()
                        .map(GrantedAuthority::getAuthority)
                        .collect(Collectors.toList()))
                .build();
    }

    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException("Not authenticated"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("Current password does not match");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new BusinessException("Choose a password that is different from the current one");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        auditService.record(userId, "PASSWORD_CHANGED", "USER", userId, "Password changed by the account owner");
    }

    public ResetCodeResponse forgotPassword(String email) {
        User user = userRepository.findByEmail(email == null ? "" : email.trim().toLowerCase()).orElse(null);
        if (user == null) {
            return new ResetCodeResponse("If that email is on the portal, a one-time code is ready.", null);
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        resetTokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .codeHash(passwordEncoder.encode(code))
                .expiresAt(LocalDateTime.now().plusMinutes(15))
                .build());
        return new ResetCodeResponse(
                "Outbound email is not configured, so this one-time code is shown here. It expires in 15 minutes.",
                code
        );
    }

    public void resetPassword(String email, String code, String newPassword) {
        User user = userRepository.findByEmail(email == null ? "" : email.trim().toLowerCase()).orElse(null);
        PasswordResetToken token = user == null ? null : resetTokenRepository.findFirstByUserIdAndUsedAtIsNullOrderByCreatedAtDesc(user.getId()).orElse(null);
        if (user == null || token == null || token.getExpiresAt().isBefore(LocalDateTime.now()) || !passwordEncoder.matches(code == null ? "" : code.trim(), token.getCodeHash())) {
            throw new BusinessException("That code is not valid or it has expired");
        }
        if (newPassword == null || newPassword.length() < 8) {
            throw new BusinessException("Use at least 8 characters");
        }
        token.setUsedAt(LocalDateTime.now());
        resetTokenRepository.save(token);
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        auditService.record(user.getId(), "PASSWORD_RESET", "USER", user.getId(), "Password reset with a one-time code");
    }

    public record ResetCodeResponse(String message, String resetCode) {}
}
