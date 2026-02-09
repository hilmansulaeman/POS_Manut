package com.manut.backend.controller;

import com.manut.backend.model.Promotion;
import com.manut.backend.payload.request.PromotionRequest;
import com.manut.backend.repository.PromotionRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import com.manut.backend.service.PromotionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/promotions")
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService promotionService;
    private final PromotionRepository promotionRepository;

    @GetMapping
    public ResponseEntity<List<Promotion>> getPromotions() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(promotionRepository.findByStoreIdAndIsActiveTrue(userDetails.getStoreId()));
    }

    @PostMapping
    public ResponseEntity<Promotion> createPromotion(@RequestBody PromotionRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(promotionService.createPromotion(userDetails.getStoreId(), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePromotion(@PathVariable Integer id) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        promotionService.deletePromotion(id, userDetails.getStoreId());
        return ResponseEntity.noContent().build();
    }
}
