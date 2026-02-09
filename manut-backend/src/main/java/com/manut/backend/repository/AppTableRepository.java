package com.manut.backend.repository;

import com.manut.backend.model.AppTable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AppTableRepository extends JpaRepository<AppTable, Integer> {
    List<AppTable> findByStoreIdOrderByNameAsc(Integer storeId);
}
