package com.eazybuy.identityservice.config;

import com.eazybuy.identityservice.entity.Role;
import com.eazybuy.identityservice.entity.User;
import com.eazybuy.identityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${application.init-admin.email}")
    private String adminEmail;

    @Value("${application.init-admin.password}")
    private String adminPassword;

    @Value("${application.init-admin.first-name}")
    private String adminFirstName;

    @Value("${application.init-admin.last-name}")
    private String adminLastName;

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already contains users — skipping admin seed");
            return;
        }

        User admin = User.builder()
                .email(adminEmail)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .firstName(adminFirstName)
                .lastName(adminLastName)
                .role(Role.ADMIN)
                .isActive(true)
                .build();

        userRepository.save(admin);
        log.info("Seeded default admin: {}", adminEmail);
    }
}
