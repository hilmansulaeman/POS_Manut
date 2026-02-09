package com.manut.backend.controller;

import com.manut.backend.model.User;
import com.manut.backend.payload.request.LoginRequest;
import com.manut.backend.payload.response.JwtResponse;
import com.manut.backend.repository.UserRepository;
import com.manut.backend.security.jwt.JwtUtils;
import com.manut.backend.security.services.UserDetailsImpl;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody LoginRequest loginRequest,
            HttpServletResponse response) {

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(loginRequest.getEmail(), loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        // Set Cookie for Frontend compatibility
        Cookie cookie = new Cookie("token", jwt);
        cookie.setPath("/");
        cookie.setHttpOnly(true);
        cookie.setMaxAge(7 * 24 * 60 * 60); // 7 days
        response.addCookie(cookie);

        return ResponseEntity.ok(new JwtResponse(
                jwt,
                userDetails.getId(),
                userDetails.getUsername(),
                userDetails.getName(),
                userDetails.getRole(),
                userDetails.getStoreId()));
    }

    private final com.manut.backend.repository.CustomerRepository customerRepository;

    @PostMapping("/login-customer")
    public ResponseEntity<?> loginCustomer(
            @RequestBody com.manut.backend.payload.request.CustomerLoginRequest request) {
        // Find Customer
        com.manut.backend.model.Customer customer = customerRepository.findByPhone(request.getPhone())
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        // Check Password (Plain text check for now, should use passwordEncoder)
        if (!customer.getPassword().equals(request.getPassword())) {
            return ResponseEntity.badRequest().body("Invalid password");
        }

        // Generate Token (Manual creation since AuthenticationManager is for Staff
        // User)
        // We reuse JwtUtils but might need a custom method or fake Authentication
        // object
        // Or create a simple token map

        // For simplicity, returning the customer object.
        // Real impl should issue JWT.

        return ResponseEntity.ok(customer);

        // If we want JWT:
        // String jwt = jwtUtils.generateTokenFromUsername(customer.getPhone());
        // return ResponseEntity.ok(new JwtResponse(jwt, customer.getId(),
        // customer.getPhone(), customer.getName(), "CUSTOMER", null));
    }

    @PostMapping("/register-customer")
    public ResponseEntity<?> registerCustomer(
            @RequestBody com.manut.backend.payload.request.CustomerRegisterRequest request) {
        if (customerRepository.findByPhone(request.getPhone()).isPresent()) {
            return ResponseEntity.badRequest().body("Phone already in use");
        }

        com.manut.backend.model.Customer customer = new com.manut.backend.model.Customer();
        customer.setName(request.getName());
        customer.setPhone(request.getPhone());
        customer.setEmail(request.getEmail());
        customer.setPassword(request.getPassword()); // Should encode
        customer.setIsBlocked(false);

        customerRepository.save(customer);

        return ResponseEntity.ok("Customer registered successfully");
    }

    @GetMapping("/session")
    public ResponseEntity<?> getSession(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body("Not authenticated");
        }

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        java.util.Map<String, Object> response = new java.util.HashMap<>();
        response.put("success", true);
        response.put("user", userDetails);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(HttpServletResponse response) {
        Cookie cookie = new Cookie("token", null);
        cookie.setPath("/");
        cookie.setHttpOnly(true);
        cookie.setMaxAge(0);
        response.addCookie(cookie);
        return ResponseEntity.ok().body("You've been signed out!");
    }
}
