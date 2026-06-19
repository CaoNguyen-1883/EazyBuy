package com.eazybuy.identityservice.service.impl;

import com.eazybuy.identityservice.dto.*;
import com.eazybuy.identityservice.entity.Role;
import com.eazybuy.identityservice.entity.User;
import com.eazybuy.identityservice.exception.DuplicateEmailException;
import com.eazybuy.identityservice.exception.DuplicatePhoneNumberException;
import com.eazybuy.identityservice.exception.InvalidCredentialsException;
import com.eazybuy.identityservice.exception.InvalidRefreshTokenException;
import com.eazybuy.identityservice.repository.UserRepository;
import com.eazybuy.identityservice.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Objects;
import java.util.Set;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {

    private static final String REFRESH_TOKEN_PREFIX = "refresh_token:";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtServiceImpl jwtService;
    private final RedisTemplate<String, String> redisTemplate;

    @Override
    public AuthResponse register(RegisterRequest request) {
        log.debug("Registering user: {}", request.getEmail());

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new DuplicateEmailException(request.getEmail());
        }

        if (request.getPhoneNumber() != null
                && userRepository.existsByPhoneNumber(request.getPhoneNumber())) {
            throw new DuplicatePhoneNumberException(request.getPhoneNumber());
        }

        User user = User.builder()
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .phoneNumber(request.getPhoneNumber())
                .role(Role.CUSTOMER)
                .isActive(true)
                .build();

        userRepository.save(user);
        log.info("User registered: {}", user.getEmail());

        return buildAuthResponse(user);
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        log.debug("Login attempt: {}", request.getEmail());

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        log.info("User logged in: {}", user.getEmail());
        return buildAuthResponse(user);
    }

    @Override
    public AuthResponse refresh(String refreshToken) {
        String key = REFRESH_TOKEN_PREFIX + refreshToken;
        String email = redisTemplate.opsForValue().get(key);

        if (email == null) {
            throw new InvalidRefreshTokenException();
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(InvalidRefreshTokenException::new);

        // Rotate: delete old refresh token, issue new one
        redisTemplate.delete(key);

        log.debug("Token refreshed for user: {}", email);
        return buildAuthResponse(user);
    }

    @Override
    public void logout(String refreshToken) {
        String key = REFRESH_TOKEN_PREFIX + refreshToken;
        Boolean deleted = redisTemplate.delete(key);
        log.debug("Logout: token deleted = {}", deleted);
    }

    @Override
    public void logoutAll(String email) {
        Set<String> keys = redisTemplate.keys(REFRESH_TOKEN_PREFIX + "*");
        if (keys != null && !keys.isEmpty()) {
            for (String key : keys) {
                String storedEmail = redisTemplate.opsForValue().get(key);
                if (email.equals(storedEmail)) {
                    redisTemplate.delete(key);
                }
            }
        }
        log.info("All sessions cleared for user: {}", email);
    }

    private AuthResponse buildAuthResponse(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        // Store refresh token in Redis
        String key = REFRESH_TOKEN_PREFIX + refreshToken;
        redisTemplate.opsForValue().set(
                key,
                user.getEmail(),
                jwtService.getRefreshTokenExpiration(),
                TimeUnit.MILLISECONDS
        );

        return new AuthResponse(
                accessToken,
                jwtService.getAccessTokenExpiration(),
                refreshToken,
                jwtService.getRefreshTokenExpiration()
        );
    }
}
