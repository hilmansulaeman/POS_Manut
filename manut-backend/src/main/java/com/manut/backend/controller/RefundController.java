package com.manut.backend.controller;

import com.manut.backend.model.Refund;
import com.manut.backend.model.User;
import com.manut.backend.repository.UserRepository;
import com.manut.backend.service.RefundService;
import com.manut.backend.service.RefundService.RefundRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/refunds")
@RequiredArgsConstructor
public class RefundController {

    private final RefundService refundService;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<?> getAllRefunds(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit,
            @RequestParam(required = false) String search) {
        Pageable pageable = PageRequest.of(page - 1, limit, Sort.by("createdAt").descending());

        // Get current user to filter by store if needed
        User currentUser = getCurrentUser();

        Page<Refund> refunds;
        if (currentUser.getRole().name().equals("SUPER_ADMIN")) {
            refunds = refundService.findAll(pageable);
        } else {
            refunds = refundService.findByStoreId(currentUser.getStoreId(), pageable);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", refunds.getContent());
        response.put("pagination", Map.of(
                "page", page,
                "limit", limit,
                "total", refunds.getTotalElements(),
                "totalPages", refunds.getTotalPages()));

        return ResponseEntity.ok(response);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<?> createRefund(@RequestBody RefundRequest request) {
        try {
            User currentUser = getCurrentUser();
            Refund refund = refundService.createRefund(request, currentUser.getId());
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "data", refund,
                    "message", "Refund processed successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("User not authenticated");
        }

        String email;
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserDetails) {
            email = ((UserDetails) principal).getUsername();
        } else {
            email = principal.toString();
        }

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
