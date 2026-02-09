package com.manut.backend.service;

import com.manut.backend.model.*;
import com.manut.backend.repository.*;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.Data;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RefundService {

    private final RefundRepository refundRepository;
    private final TransactionRepository transactionRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final StockMovementRepository stockMovementRepository;
    private final UserRepository userRepository;

    public Page<Refund> findAll(Pageable pageable) {
        return refundRepository.findAll(pageable);
    }

    public Page<Refund> findByStoreId(Integer storeId, Pageable pageable) {
        return refundRepository.findByTransactionStoreId(storeId, pageable);
    }

    public Refund findById(Integer id) {
        return refundRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Refund not found with id: " + id));
    }

    @Transactional
    public Refund createRefund(RefundRequest request, Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Transaction transaction = transactionRepository.findById(request.getTransactionId())
                .orElseThrow(() -> new RuntimeException("Transaction not found"));

        Refund refund = new Refund();
        refund.setTransaction(transaction);
        refund.setCreatedByUser(user);
        refund.setReason(request.getReason());
        refund.setTotalAmount(request.getTotalAmount());

        List<RefundItem> items = request.getItems().stream().map(itemRequest -> {
            Product product = productRepository.findById(itemRequest.getProductId())
                    .orElseThrow(() -> new RuntimeException("Product not found"));

            RefundItem item = new RefundItem();
            item.setRefund(refund);
            item.setProduct(product);
            item.setQuantity(itemRequest.getQuantity());
            item.setAmount(itemRequest.getAmount());
            return item;
        }).collect(Collectors.toList());

        refund.setItems(items);
        Refund savedRefund = refundRepository.save(refund);

        // Update Inventory & Log Movement
        for (RefundItem item : items) {
            Inventory inventory = inventoryRepository.findByStoreIdAndProductId(
                    transaction.getStore().getId(), item.getProduct().getId())
                    .orElse(null);

            if (inventory != null) {
                inventory.setQuantity(inventory.getQuantity() + item.getQuantity());
                inventoryRepository.save(inventory);

                // Log Movement
                StockMovement movement = new StockMovement();
                movement.setStore(transaction.getStore());
                movement.setProduct(item.getProduct());
                movement.setType(StockMovementType.REFUND);
                movement.setQuantity(item.getQuantity());
                movement.setBalanceAfter(inventory.getQuantity());
                movement.setReference("REFUND-" + savedRefund.getId());
                movement.setNotes("Refund from transaction " + transaction.getTransactionNo());
                movement.setCreatedByUser(user);
                stockMovementRepository.save(movement);
            }
        }

        return savedRefund;
    }

    @Data
    public static class RefundRequest {
        private Integer transactionId;
        private BigDecimal totalAmount;
        private String reason;
        private List<RefundItemRequest> items;
    }

    @Data
    public static class RefundItemRequest {
        private Integer productId;
        private Integer quantity;
        private BigDecimal amount;
    }
}
