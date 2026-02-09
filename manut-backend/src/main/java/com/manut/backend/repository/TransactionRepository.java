package com.manut.backend.repository;

import com.manut.backend.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Integer> {
        @org.springframework.data.jpa.repository.EntityGraph(attributePaths = { "items", "items.product", "payment",
                        "customer", "cashier" })
        List<Transaction> findByStoreIdOrderByCreatedAtDesc(Integer storeId);

        List<Transaction> findByStoreIdAndStatusOrderByCreatedAtDesc(Integer storeId,
                        com.manut.backend.model.TransactionStatus status);

        List<Transaction> findByStoreIdAndCreatedAtBetweenOrderByCreatedAtDesc(Integer storeId,
                        java.time.LocalDateTime startDate, java.time.LocalDateTime endDate);
}
