package com.manut.backend.repository;

import com.manut.backend.model.Inventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryRepository extends JpaRepository<Inventory, Integer> {
    Optional<Inventory> findByStoreIdAndProductId(Integer storeId, Integer productId);

    @org.springframework.data.jpa.repository.Query("SELECT i FROM Inventory i WHERE i.storeId = :storeId AND i.quantity < i.minStock")
    List<Inventory> findLowStock(Integer storeId);

    List<Inventory> findByStoreId(Integer storeId);
}
