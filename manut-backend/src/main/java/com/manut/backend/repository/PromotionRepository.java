package com.manut.backend.repository;

import com.manut.backend.model.Promotion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PromotionRepository extends JpaRepository<Promotion, Integer> {
    List<Promotion> findByStoreIdAndIsActiveTrue(Integer storeId);

    Optional<Promotion> findByCodeAndStoreId(String code, Integer storeId);
}
