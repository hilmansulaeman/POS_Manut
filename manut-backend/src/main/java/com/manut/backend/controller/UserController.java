package com.manut.backend.controller;

import com.manut.backend.model.User;
import com.manut.backend.repository.UserRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final com.manut.backend.repository.StoreRepository storeRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @GetMapping
    public ResponseEntity<List<User>> getStoreStaff() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(userRepository.findByStoreId(userDetails.getStoreId()));
    }

    @PostMapping
    public ResponseEntity<?> createUser(@RequestBody com.manut.backend.payload.request.UserRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();

        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            return ResponseEntity.badRequest()
                    .body(new com.manut.backend.payload.response.MessageResponse("Error: Email is already in use!"));
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        try {
            user.setRole(com.manut.backend.model.UserRole.valueOf(request.getRole()));
        } catch (IllegalArgumentException e) {
            user.setRole(com.manut.backend.model.UserRole.STAFF);
        }

        user.setStore(storeRepository.getReferenceById(userDetails.getStoreId()));
        user.setIsActive(true);
        userRepository.save(user);

        return ResponseEntity
                .ok(new com.manut.backend.payload.response.MessageResponse("User registered successfully!"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Integer id,
            @RequestBody com.manut.backend.payload.request.UserRequest request) {
        User user = userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));

        user.setName(request.getName());
        user.setEmail(request.getEmail());
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getRole() != null) {
            try {
                user.setRole(com.manut.backend.model.UserRole.valueOf(request.getRole()));
            } catch (Exception e) {
            }
        }
        userRepository.save(user);
        return ResponseEntity.ok(new com.manut.backend.payload.response.MessageResponse("User updated successfully!"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Integer id) {
        User user = userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setIsActive(false);
        userRepository.save(user);
        return ResponseEntity.ok(new com.manut.backend.payload.response.MessageResponse("User deactivated!"));
    }
}
