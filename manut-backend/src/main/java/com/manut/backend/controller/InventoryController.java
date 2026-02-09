package com.manut.backend.controller;

import com.manut.backend.model.Inventory;
import com.manut.backend.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;
    private final com.manut.backend.repository.InventoryRepository inventoryRepository;
    private final com.manut.backend.repository.StockMovementRepository stockMovementRepository;
    private final com.manut.backend.repository.UserRepository userRepository;

    // GET /api/inventory?storeId=1&productId=1
    // GET /api/inventory?productId=1 (Optional)
    @GetMapping
    public ResponseEntity<?> getInventory(@RequestParam(required = false) Integer productId) {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();

        if (productId != null) {
            return ResponseEntity.ok(inventoryService.getInventory(userDetails.getStoreId(), productId));
        } else {
            return ResponseEntity.ok(inventoryService.getAllInventory(userDetails.getStoreId()));
        }
    }

    @PostMapping("/restock")
    public ResponseEntity<?> restock(@RequestBody com.manut.backend.payload.request.InventoryRestockRequest request) {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        com.manut.backend.model.User user = userRepository.getReferenceById(userDetails.getId());

        for (com.manut.backend.payload.request.InventoryRestockRequest.RestockItem item : request.getItems()) {
            inventoryService.updateStock(
                    userDetails.getStoreId(),
                    item.getProductId(),
                    item.getQuantity(),
                    com.manut.backend.model.StockMovementType.RESTOCK,
                    user,
                    null);
        }
        return ResponseEntity.ok("Restock successful");
    }

    @PatchMapping("/adjustment")
    public ResponseEntity<?> adjustStock(
            @RequestBody com.manut.backend.payload.request.InventoryAdjustmentRequest request) {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        com.manut.backend.model.User user = userRepository.getReferenceById(userDetails.getId());

        inventoryService.updateStock(
                userDetails.getStoreId(),
                request.getProductId(),
                request.getQuantityChange(),
                request.getType(),
                user,
                null);
        return ResponseEntity.ok().body("Stock adjusted successfully");
    }

    @GetMapping("/logs")
    public ResponseEntity<?> getInventoryLogs() {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return ResponseEntity.ok(stockMovementRepository.findByStoreIdOrderByCreatedAtDesc(userDetails.getStoreId()));
    }

    @GetMapping("/low-stock")
    public ResponseEntity<?> getLowStock() {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return ResponseEntity.ok(inventoryRepository.findLowStock(userDetails.getStoreId()));
    }
}
