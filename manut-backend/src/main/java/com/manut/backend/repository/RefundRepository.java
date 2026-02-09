package com.manut.backend.repository;

import com.manut.backend.model.Refund;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface RefundRepository extends JpaRepository<Refund, Integer> {

    // Find refunds by transaction store
    Page<Refund> findByTransactionStoreId(Integer storeId, Pageable pageable);

    // Find refunds within date range
    Page<Refund> findByCreatedAtBetween(LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

    // Find refunds by store and date range
    Page<Refund> findByTransactionStoreIdAndCreatedAtBetween(Integer storeId, LocalDateTime startDate,
            LocalDateTime endDate, Pageable pageable);
}
