package com.eazybuy.identityservice.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Authentication response with tokens")
public class AuthResponse {

    @Schema(description = "JWT access token", example = "eyJhbGciOiJIUzM4NCJ9...")
    private String accessToken;

    @Schema(description = "Access token expiration in milliseconds", example = "900000")
    private long expiresIn;

    @Schema(description = "JWT refresh token for obtaining new access tokens", example = "eyJhbGciOiJIUzM4NCJ9...")
    private String refreshToken;

    @Schema(description = "Refresh token expiration in milliseconds", example = "604800000")
    private long refreshTokenExpiresIn;
}
