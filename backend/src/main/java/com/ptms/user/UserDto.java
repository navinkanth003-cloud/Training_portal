package com.ptms.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Builder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class UserDto {

    public record Response(
            UUID id,
            String email,
            String fullName,
            String phone,
            String status,
            Boolean emailVerified,
            List<String> roles,
            UUID collegeId,
            LocalDateTime createdAt
    ) {}

    public record CreateRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Invalid email format")
            String email,

            @NotBlank(message = "Password is required")
            String password,

            @NotBlank(message = "Full name is required")
            String fullName,

            String phone,
            String role,
            UUID collegeId
    ) {}

    public record UpdateRequest(
            String fullName,
            String phone,
            String status
    ) {}
}
