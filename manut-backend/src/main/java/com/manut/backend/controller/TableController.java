package com.manut.backend.controller;

import com.manut.backend.model.AppTable;
import com.manut.backend.model.Store;
import com.manut.backend.repository.AppTableRepository;
import com.manut.backend.repository.StoreRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tables")
@RequiredArgsConstructor
public class TableController {

    private final AppTableRepository tableRepository;
    private final StoreRepository storeRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER')")
    public ResponseEntity<?> getAllTables() {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                    .getAuthentication().getPrincipal();
            Integer storeId = userDetails.getStoreId();

            List<AppTable> tables = tableRepository.findByStoreIdOrderByNameAsc(storeId);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tables);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(500).body(errorResponse);
        }
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER')")
    public ResponseEntity<?> updateTableStatus(@PathVariable Integer id, @RequestBody Map<String, String> request) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                    .getAuthentication().getPrincipal();

            AppTable table = tableRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Table not found"));

            if (!table.getStoreId().equals(userDetails.getStoreId())) {
                return ResponseEntity.status(403).body("Unauthorized to update this table");
            }

            if (request.containsKey("status")) {
                table.setStatus(com.manut.backend.model.TableStatus.valueOf(request.get("status")));
            }

            tableRepository.save(table);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Table status updated successfully");

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(500).body(errorResponse);
        }
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<?> createTable(@RequestBody AppTable tableRequest) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                    .getAuthentication().getPrincipal();

            Store store = storeRepository.findById(userDetails.getStoreId())
                    .orElseThrow(() -> new RuntimeException("Store not found"));
            tableRequest.setStore(store);

            if (tableRequest.getStatus() == null) {
                tableRequest.setStatus(com.manut.backend.model.TableStatus.AVAILABLE);
            }

            AppTable savedTable = tableRepository.save(tableRequest);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", savedTable);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(500).body(errorResponse);
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<?> updateTable(@PathVariable Integer id, @RequestBody AppTable tableRequest) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                    .getAuthentication().getPrincipal();

            AppTable table = tableRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Table not found"));

            if (!table.getStoreId().equals(userDetails.getStoreId())) {
                return ResponseEntity.status(403).body("Unauthorized to update this table");
            }

            table.setName(tableRequest.getName());
            table.setCapacity(tableRequest.getCapacity());
            table.setLocation(tableRequest.getLocation());
            if (tableRequest.getStatus() != null) {
                table.setStatus(tableRequest.getStatus());
            }

            tableRepository.save(table);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", table);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(500).body(errorResponse);
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<?> deleteTable(@PathVariable Integer id) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext()
                    .getAuthentication().getPrincipal();

            AppTable table = tableRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Table not found"));

            if (!table.getStoreId().equals(userDetails.getStoreId())) {
                return ResponseEntity.status(403).body("Unauthorized to delete this table");
            }

            tableRepository.delete(table);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Table deleted successfully");

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> errorResponse = new HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(500).body(errorResponse);
        }
    }
}
