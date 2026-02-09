package com.manut.backend.repository;

import com.manut.backend.model.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Integer> {
    List<StockMovement> findByStoreIdOrderByCreatedAtDesc(Integer storeId);
}
