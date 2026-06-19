package com.eazybuy.identityservice.service;

import com.eazybuy.identityservice.dto.*;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    AuthResponse refresh(String refreshToken);

    void logout(String refreshToken);

    void logoutAll(String email);
}
