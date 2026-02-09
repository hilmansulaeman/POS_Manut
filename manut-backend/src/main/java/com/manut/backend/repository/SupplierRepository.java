package com.manut.backend.repository;

import com.manut.backend.model.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Integer> {
    List<Supplier> findByStoreIdAndIsActiveTrue(Integer storeId);

    List<Supplier> findByStoreId(Integer storeId);
}
