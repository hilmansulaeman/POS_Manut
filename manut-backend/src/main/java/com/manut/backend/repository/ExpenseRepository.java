package com.manut.backend.repository;

import com.manut.backend.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Integer> {
    List<Expense> findByStoreIdOrderByDateDesc(Integer storeId);

    List<Expense> findByStoreIdAndDateBetween(Integer storeId, java.time.LocalDateTime startDate,
            java.time.LocalDateTime endDate);
}
