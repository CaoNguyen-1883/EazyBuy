package com.eazybuy.identityservice.controller;

import com.eazybuy.identityservice.dto.UpdateUserRequest;
import com.eazybuy.identityservice.dto.UserResponse;
import com.eazybuy.identityservice.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "User profile and administrative management")
public class UserController {

    private final UserService userService;

    @Operation(
            summary = "List all users",
            description = "Returns a paginated list of all registered users. Requires ADMIN role."
    )
    @ApiResponse(responseCode = "200", description = "Users retrieved successfully")
    @ApiResponse(responseCode = "401", description = "Not authenticated",
            content = @Content(schema = @Schema(hidden = true)))
    @ApiResponse(responseCode = "403", description = "Access denied (non-ADMIN)",
            content = @Content(schema = @Schema(hidden = true)))
    @GetMapping
    public ResponseEntity<Page<UserResponse>> listUsers(
            @Parameter(description = "Pagination and sorting parameters")
            Pageable pageable) {
        Page<UserResponse> users = userService.findAll(pageable);
        return ResponseEntity.ok(users);
    }

    @Operation(
            summary = "Get my profile",
            description = "Returns the authenticated user's own profile."
    )
    @ApiResponse(responseCode = "200", description = "Profile retrieved")
    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMyProfile(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.ok(userService.findById(userId));
    }

    @Operation(
            summary = "Update my profile",
            description = "Updates the authenticated user's first name, last name, and phone number."
    )
    @ApiResponse(responseCode = "200", description = "Profile updated")
    @ApiResponse(responseCode = "409", description = "Phone number already taken")
    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateUserRequest request) {
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.ok(userService.updateProfile(userId, request));
    }
}
