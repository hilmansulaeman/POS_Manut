package com.manut.backend.controller;

import com.manut.backend.model.Store;
import com.manut.backend.repository.StoreRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SettingsController {

    private final StoreRepository storeRepository;

    @GetMapping("/store")
    public ResponseEntity<Store> getStoreSettings() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(storeRepository.findById(userDetails.getStoreId())
                .orElseThrow(() -> new RuntimeException("Store not found")));
    }

    @PutMapping("/store")
    public ResponseEntity<Store> updateStoreSettings(@RequestBody Store storeDetails) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        Store store = storeRepository.findById(userDetails.getStoreId())
                .orElseThrow(() -> new RuntimeException("Store not found"));

        store.setName(storeDetails.getName());
        store.setAddress(storeDetails.getAddress());
        store.setPhone(storeDetails.getPhone());
        // Add other settings fields if they exist in Store entity

        return ResponseEntity.ok(storeRepository.save(store));
    }
}
