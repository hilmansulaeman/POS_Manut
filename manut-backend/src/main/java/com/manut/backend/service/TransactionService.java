package com.manut.backend.service;

import com.manut.backend.dto.TransactionDTO;
import com.manut.backend.model.*;
import com.manut.backend.payload.request.CartItemRequest;
import com.manut.backend.payload.request.TransactionRequest;
import com.manut.backend.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final TransactionItemRepository transactionItemRepository;
    private final StoreRepository storeRepository;
    private final ProductRepository productRepository;
    private final InventoryService inventoryService;
    private final CustomerRepository customerRepository;
    private final ShiftService shiftService; // Injected
    private final ObjectMapper objectMapper;
    private final PaymentRepository paymentRepository;

    @Transactional
    public Transaction createTransaction(Integer storeId, User cashier, TransactionRequest request) {
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new RuntimeException("Store not found"));

        Transaction transaction = new Transaction();
        transaction.setStore(store);
        transaction.setCashier(cashier);

        // Link to current shift if active
        shiftService.getCurrentShift(cashier.getId()).ifPresent(transaction::setShift);
        transaction.setTransactionNo("TRX-" + System.currentTimeMillis()); // Simple ID gen
        transaction.setPaymentMethod(request.getPaymentMethod());
        transaction.setPaymentStatus(request.getPaymentStatus());
        transaction.setStatus(TransactionStatus.COMPLETED); // Default for immediate sale
        transaction.setSubtotal(request.getSubtotal());
        transaction.setTax(request.getTax());
        transaction.setDiscount(request.getDiscount());
        transaction.setTotal(request.getTotal());
        transaction.setNote(request.getNote());
        transaction.setCreatedAt(LocalDateTime.now()); // Explicit or auto

        // Handle Customer
        if (request.getCustomerId() != null) {
            customerRepository.findById(request.getCustomerId())
                    .ifPresent(transaction::setCustomer);
        }

        Transaction savedTransaction = transactionRepository.save(transaction);

        // Create and Link Payment object
        Payment payment = new Payment();
        payment.setTransaction(savedTransaction);
        payment.setMethod(request.getPaymentMethod());
        payment.setAmount(request.getTotal());
        payment.setStatus(request.getPaymentStatus() != null ? request.getPaymentStatus() : PaymentStatus.PAID);
        
        // Store cash received and change in metadata if CASH payment
        if (request.getPaymentMethod() == PaymentMethod.CASH && request.getCashReceived() != null) {
            try {
                java.math.BigDecimal change = request.getCashReceived().subtract(request.getTotal());
                String metadata = objectMapper.writeValueAsString(
                    java.util.Map.of(
                        "cashReceived", request.getCashReceived().toString(),
                        "change", change.toString()
                    )
                );
                payment.setMetadata(metadata);
            } catch (Exception e) {
                // Log error but don't fail transaction
            }
        }
        
        paymentRepository.save(payment);

        savedTransaction.setPayment(payment);

        // Process Items
        for (CartItemRequest itemCallback : request.getItems()) {
            Product product = productRepository.findById(itemCallback.getProductId())
                    .orElseThrow(() -> new RuntimeException("Product not found: " + itemCallback.getProductId()));

            TransactionItem item = new TransactionItem();
            item.setTransaction(savedTransaction);
            item.setProduct(product);
            item.setQuantity(itemCallback.getQuantity());
            item.setPrice(itemCallback.getPrice()); // Or fetch from product if secure mode
            item.setCostPrice(product.getCostPrice()); // Snapshot cost
            item.setSubtotal(itemCallback.getPrice().multiply(new java.math.BigDecimal(itemCallback.getQuantity())));
            if (itemCallback.getModifiers() != null) {
                try {
                    item.setModifiers(objectMapper.writeValueAsString(itemCallback.getModifiers()));
                } catch (Exception e) {
                    // Log or handle error
                }
            }
            item.setNote(itemCallback.getNote());

            transactionItemRepository.save(item);

            // Deduct Stock
            inventoryService.updateStock(
                    storeId,
                    product.getId(),
                    -itemCallback.getQuantity(),
                    StockMovementType.SALE,
                    cashier,
                    savedTransaction.getId());
        }

        return savedTransaction;
    }

    @Transactional(readOnly = true)
    public java.util.List<TransactionDTO> getTransactionsByStore(Integer storeId) {
        return transactionRepository.findByStoreIdOrderByCreatedAtDesc(storeId)
                .stream()
                .map(TransactionDTO::fromEntity)
                .collect(java.util.stream.Collectors.toList());
    }

    @Transactional
    public void processRefund(Integer transactionId, com.manut.backend.payload.request.TransactionRefundRequest request,
            User user) {
        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new RuntimeException("Transaction not found"));

        // Loop items and restore stock
        for (com.manut.backend.payload.request.TransactionRefundRequest.RefundItem refundItem : request.getItems()) {
            inventoryService.updateStock(
                    transaction.getStore().getId(),
                    refundItem.getProductId(),
                    refundItem.getQuantity(),
                    StockMovementType.REFUND,
                    user,
                    transactionId);
        }

        transaction.setStatus(TransactionStatus.REFUNDED);
        transactionRepository.save(transaction);
    }
}
