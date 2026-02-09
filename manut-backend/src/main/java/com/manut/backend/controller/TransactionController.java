package com.manut.backend.controller;

import com.manut.backend.dto.TransactionDTO;
import com.manut.backend.model.Transaction;
import com.manut.backend.model.User;
import com.manut.backend.payload.request.TransactionRequest;
import com.manut.backend.repository.UserRepository;
import com.manut.backend.service.TransactionService;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;
    private final UserRepository userRepository;
    private final com.manut.backend.repository.TransactionRepository transactionRepository;

    @GetMapping
    public ResponseEntity<List<TransactionDTO>> getAllTransactions() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(transactionService.getTransactionsByStore(userDetails.getStoreId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Transaction> getTransaction(@PathVariable Integer id) {
        return transactionRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<?> payTransaction(@PathVariable Integer id) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found"));
        // Logic to process payment
        // transaction.setPaymentStatus(PaymentStatus.PAID);
        // transaction.setPaymentMethod(...)
        // transactionRepository.save(transaction);
        return ResponseEntity.ok(transaction);
    }

    @PostMapping("/{id}/void")
    public ResponseEntity<?> voidTransaction(@PathVariable Integer id) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Transaction not found"));
        // Logic to void (refund stock?)
        transaction.setStatus(com.manut.backend.model.TransactionStatus.VOID);
        transactionRepository.save(transaction);
        return ResponseEntity.ok(transaction);
    }

    @PostMapping("/{id}/refund")
    public ResponseEntity<?> refundTransaction(
            @PathVariable Integer id,
            @RequestBody com.manut.backend.payload.request.TransactionRefundRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        User cashier = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        transactionService.processRefund(id, request, cashier);
        return ResponseEntity.ok("Refund processed successfully");
    }

    @GetMapping("/payment-methods")
    public ResponseEntity<com.manut.backend.model.PaymentMethod[]> getPaymentMethods() {
        return ResponseEntity.ok(com.manut.backend.model.PaymentMethod.values());
    }

    @PostMapping
    public ResponseEntity<Transaction> createTransaction(@RequestBody TransactionRequest request) {
        // Get Current User (Cashier)
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal(); // Assuming auth is set

        // Find User Entity
        User cashier = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new RuntimeException("Fail! -> Cause: User not found."));

        Transaction transaction = transactionService.createTransaction(
                userDetails.getStoreId(), // Store ID from token
                cashier,
                request);
        return ResponseEntity.ok(transaction);
    }
}
