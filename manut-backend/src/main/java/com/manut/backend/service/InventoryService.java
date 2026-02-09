package com.manut.backend.service;

import com.manut.backend.exception.ResourceNotFoundException;
import com.manut.backend.model.*;
import com.manut.backend.repository.InventoryRepository;
import com.manut.backend.repository.ProductRepository;
import com.manut.backend.repository.StockMovementRepository;
import com.manut.backend.repository.StoreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository stockMovementRepository;
    private final ProductRepository productRepository;
    private final StoreRepository storeRepository;

    public Inventory getInventory(Integer storeId, Integer productId) {
        return inventoryRepository.findByStoreIdAndProductId(storeId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory not found for product id: " + productId));
    }

    /**
     * Update stock and log movement.
     * 
     * @param storeId
     * @param productId
     * @param quantityChange Positive to add, negative to deduct.
     * @param type           Reason/Type of movement
     * @param user           User performing the action (optional)
     * @param referenceId    Reference ID (e.g. Transaction ID, PO ID)
     */
    @Transactional
    public void updateStock(Integer storeId, Integer productId, Integer quantityChange,
            StockMovementType type, User user, Integer referenceId) {

        Inventory inventory = inventoryRepository.findByStoreIdAndProductId(storeId, productId)
                .orElseGet(() -> createInitialInventory(storeId, productId));

        int newQuantity = inventory.getQuantity() + quantityChange;

        // Validation: Prevent negative stock?
        // For POS, maybe allow it but warn? Implementing strict check for now.
        if (newQuantity < 0 && type == StockMovementType.SALE) {
            // throw new RuntimeException("Insufficient stock for product id: " +
            // productId);
            // Allow negative stock for now, common in simple POS
        }

        inventory.setQuantity(newQuantity);
        inventoryRepository.save(inventory);

        // Log Movement
        StockMovement movement = new StockMovement();
        movement.setStore(inventory.getStore());
        movement.setProduct(inventory.getProduct());
        movement.setQuantity(quantityChange);
        movement.setBalanceAfter(newQuantity);
        movement.setType(type);
        movement.setCreatedByUser(user);
        // movement.setTransactionId / PurchaseOrderId (would need flexible mapping or
        // separate fields)
        // For simplicity, we assume reference handling or basic logging.

        stockMovementRepository.save(movement);
    }

    private Inventory createInitialInventory(Integer storeId, Integer productId) {
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        Inventory inv = new Inventory();
        inv.setStore(store);
        inv.setProduct(product);
        inv.setQuantity(0);
        inv.setMinStock(5); // Default
        return inventoryRepository.save(inv);
    }

    public java.util.List<Inventory> getAllInventory(Integer storeId) {
        return inventoryRepository.findByStoreId(storeId);
    }
}
