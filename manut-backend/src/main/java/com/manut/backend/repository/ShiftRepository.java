package com.manut.backend.repository;

import com.manut.backend.model.Shift;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShiftRepository extends JpaRepository<Shift, Integer> {
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = { "cashier" })
    Optional<Shift> findByCashierIdAndEndTimeIsNull(Integer cashierId);

    List<Shift> findByStoreIdOrderByStartTimeDesc(Integer storeId);

    List<Shift> findByStoreIdAndStatusOrderByStartTimeDesc(Integer storeId, com.manut.backend.model.ShiftStatus status);
}
