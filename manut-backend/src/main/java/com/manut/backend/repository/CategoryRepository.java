package com.manut.backend.repository;

import com.manut.backend.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Integer> {
    @org.springframework.data.jpa.repository.Query("SELECT c FROM Category c LEFT JOIN FETCH c.products WHERE c.storeId = :storeId")
    List<Category> findByStoreId(Integer storeId);

    Optional<Category> findBySlug(String slug);
}
