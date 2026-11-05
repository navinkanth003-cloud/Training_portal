package com.ptms.college;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.UUID;

public class CollegeDto {

    public record Response(
            UUID id,
            UUID organizationId,
            String name,
            String code,
            String address,
            String city,
            String state,
            String phone,
            String email,
            String status,
            LocalDateTime createdAt
    ) {}

    public record CreateRequest(
            @NotNull(message = "Organization ID is required")
            UUID organizationId,

            @NotBlank(message = "College name is required")
            String name,

            @NotBlank(message = "College code is required")
            String code,

            String address,
            String city,
            String state,
            String phone,
            String email
    ) {}

    public record UpdateRequest(
            String name,
            String address,
            String city,
            String state,
            String phone,
            String email,
            String status
    ) {}
}
