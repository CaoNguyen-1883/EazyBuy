package com.eazybuy.identityservice.service;

import com.eazybuy.identityservice.entity.User;

public interface JwtService {

    String generateAccessToken(User user);

    String generateRefreshToken(User user);

    boolean validateAccessToken(String token);

    String extractEmailFromAccessToken(String token);
}
