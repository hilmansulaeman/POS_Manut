package com.manut.backend.repository;

import com.manut.backend.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {
    @org.springframework.data.jpa.repository.Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.inventory LEFT JOIN FETCH p.category WHERE p.storeId = :storeId")
    List<Product> findByStoreId(Integer storeId);

    List<Product> findByCategoryId(Integer categoryId);

    Optional<Product> findBySku(String sku);
}
