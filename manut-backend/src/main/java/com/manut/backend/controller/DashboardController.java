package com.manut.backend.controller;

import com.manut.backend.model.Inventory;
import com.manut.backend.repository.CustomerRepository;
import com.manut.backend.repository.InventoryRepository;
import com.manut.backend.repository.ProductRepository;
import com.manut.backend.repository.TransactionRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final TransactionRepository transactionRepository;
    private final InventoryRepository inventoryRepository;

    @GetMapping("/stats")
    public ResponseEntity<?> getDashboardStats() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        Integer storeId = 1; // Default
        if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl) {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            if (userDetails.getStoreId() != null) {
                storeId = userDetails.getStoreId();
            }
        }

        Map<String, Object> data = new HashMap<>();

        // Summary
        Map<String, Object> summary = new HashMap<>();
        summary.put("totalProducts", productRepository.count());
        summary.put("totalCustomers", customerRepository.count());
        summary.put("totalTransactions", transactionRepository.count());
        summary.put("totalRevenue", 0); // Placeholder
        summary.put("transactionsToday", 0);
        summary.put("revenueChange", 0);
        summary.put("netProfitToday", 0);
        data.put("summary", summary);

        // Recent Transactions
        data.put("recentTransactions", new ArrayList<>());

        // Low Stock
        List<Inventory> lowStock = inventoryRepository.findLowStock(storeId);
        data.put("lowStockItems", lowStock);

        data.put("topSellingProducts", new ArrayList<>());
        data.put("salesChart", new ArrayList<>());
        data.put("paymentChart", new ArrayList<>());

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", data);

        return ResponseEntity.ok(response);
    }
}
