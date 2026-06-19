package com.eazybuy.identityservice.service;

import com.eazybuy.identityservice.dto.UpdateUserRequest;
import com.eazybuy.identityservice.dto.UserResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface UserService {

    Page<UserResponse> findAll(Pageable pageable);

    UserResponse findById(Long id);

    UserResponse updateProfile(Long id, UpdateUserRequest request);
}
