package com.manut.backend.controller;

import com.manut.backend.model.Transaction;
import com.manut.backend.repository.TransactionRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

        private final TransactionRepository transactionRepository;
        private final com.manut.backend.repository.ExpenseRepository expenseRepository;

        @GetMapping("/sales-summary")
        public ResponseEntity<?> getSalesSummary(
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {

                UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                                .getPrincipal();
                Integer storeId = userDetails.getStoreId();

                LocalDateTime start = (startDate != null) ? startDate : LocalDate.now().atStartOfDay();
                LocalDateTime end = (endDate != null) ? endDate : LocalDate.now().atTime(23, 59, 59);

                List<Transaction> transactions = transactionRepository.findByStoreIdOrderByCreatedAtDesc(storeId)
                                .stream()
                                .filter(t -> t.getCreatedAt().isAfter(start) && t.getCreatedAt().isBefore(end))
                                .collect(Collectors.toList());

                Double totalSales = transactions.stream()
                                .mapToDouble(t -> t.getTotal() != null ? t.getTotal().doubleValue() : 0.0)
                                .sum();

                long count = transactions.size();

                Map<String, Object> summary = new HashMap<>();
                summary.put("totalSales", totalSales);
                summary.put("totalTransactions", count);
                summary.put("averageTransaction", count > 0 ? totalSales / count : 0);

                Map<String, Object> response = new HashMap<>();
                response.put("summary", summary);

                return ResponseEntity.ok(response);
        }

        @GetMapping("/top-products")
        public ResponseEntity<?> getTopProducts(
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
                        @RequestParam(defaultValue = "5") int limit) {

                UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                                .getPrincipal();
                Integer storeId = userDetails.getStoreId();

                LocalDateTime start = (startDate != null) ? startDate : LocalDate.now().atStartOfDay();
                LocalDateTime end = (endDate != null) ? endDate : LocalDate.now().atTime(23, 59, 59);

                List<Transaction> transactions = transactionRepository.findByStoreIdOrderByCreatedAtDesc(storeId)
                                .stream()
                                .filter(t -> t.getCreatedAt().isAfter(start) && t.getCreatedAt().isBefore(end))
                                .collect(Collectors.toList());

                // Aggregate Product Sales
                Map<Integer, Map<String, Object>> productStats = new HashMap<>();

                for (Transaction t : transactions) {
                        for (com.manut.backend.model.TransactionItem item : t.getItems()) {
                                Integer pId = item.getProduct().getId();
                                productStats.putIfAbsent(pId, new HashMap<>());
                                Map<String, Object> stats = productStats.get(pId);

                                // Init
                                if (!stats.containsKey("product")) {
                                        Map<String, Object> pInfo = new HashMap<>();
                                        pInfo.put("name", item.getProduct().getName());
                                        pInfo.put("category",
                                                        item.getProduct().getCategory() != null
                                                                        ? item.getProduct().getCategory().getName()
                                                                        : "Uncategorized");
                                        stats.put("product", pInfo);
                                        stats.put("stats", new HashMap<String, Object>() {
                                                {
                                                        put("totalQuantitySold", 0);
                                                        put("totalRevenue", 0.0);
                                                }
                                        });
                                }

                                @SuppressWarnings("unchecked")
                                Map<String, Object> innerStats = (Map<String, Object>) stats.get("stats");
                                innerStats.put("totalQuantitySold",
                                                (Integer) innerStats.get("totalQuantitySold") + item.getQuantity());
                                innerStats.put("totalRevenue",
                                                (Double) innerStats.get("totalRevenue") + (item.getSubtotal() != null
                                                                ? item.getSubtotal().doubleValue()
                                                                : 0.0));
                        }
                }

                List<Map<String, Object>> result = productStats.values().stream()
                                .sorted((a, b) -> {
                                        Map s1 = (Map) a.get("stats");
                                        Map s2 = (Map) b.get("stats");
                                        Double r1 = (Double) s1.get("totalRevenue");
                                        Double r2 = (Double) s2.get("totalRevenue");
                                        return r2.compareTo(r1);
                                })
                                .limit(limit)
                                .collect(Collectors.toList());

                return ResponseEntity.ok(result);
        }

        @GetMapping("/financial")
        public ResponseEntity<?> getFinancialReport(
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
                        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

                UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                                .getPrincipal();
                Integer storeId = userDetails.getStoreId();

                LocalDateTime start = (startDate != null) ? startDate.atStartOfDay() : LocalDate.now().atStartOfDay();
                LocalDateTime end = (endDate != null) ? endDate.atTime(23, 59, 59) : LocalDate.now().atTime(23, 59, 59);

                List<Transaction> transactions = transactionRepository
                                .findByStoreIdAndCreatedAtBetweenOrderByCreatedAtDesc(storeId, start, end);

                List<com.manut.backend.model.Expense> expenses = expenseRepository.findByStoreIdAndDateBetween(storeId,
                                start, end);

                double grossSales = transactions.stream()
                                .mapToDouble(t -> t.getSubtotal() != null ? t.getSubtotal().doubleValue() : 0.0)
                                .sum();

                double totalPromoDiscount = transactions.stream()
                                .mapToDouble(t -> t.getPromoDiscount() != null ? t.getPromoDiscount().doubleValue()
                                                : 0.0)
                                .sum();

                double totalPointsDiscount = transactions.stream()
                                .mapToDouble(t -> t.getPointsValue() != null ? t.getPointsValue().doubleValue() : 0.0)
                                .sum();

                double transactionDiscounts = transactions.stream()
                                .mapToDouble(t -> t.getDiscount() != null ? t.getDiscount().doubleValue() : 0.0)
                                .sum();

                double totalDiscounts = totalPromoDiscount + totalPointsDiscount + transactionDiscounts;

                double netSales = transactions.stream()
                                .mapToDouble(t -> {
                                        double total = t.getTotal() != null ? t.getTotal().doubleValue() : 0.0;
                                        double tax = t.getTax() != null ? t.getTax().doubleValue() : 0.0;
                                        return total - tax;
                                })
                                .sum();

                double cogs = transactions.stream()
                                .flatMap(t -> t.getItems().stream())
                                .mapToDouble(item -> {
                                        double cost = item.getCostPrice() != null ? item.getCostPrice().doubleValue()
                                                        : 0.0;
                                        return cost * item.getQuantity();
                                })
                                .sum();

                double grossProfit = netSales - cogs;

                double totalExpenses = expenses.stream()
                                .mapToDouble(e -> e.getAmount() != null ? e.getAmount().doubleValue() : 0.0)
                                .sum();

                double netProfit = grossProfit - totalExpenses;

                double grossMargin = (netSales > 0) ? (grossProfit / netSales) * 100 : 0;
                double netMargin = (netSales > 0) ? (netProfit / netSales) * 100 : 0;

                Map<String, Object> metrics = new HashMap<>();
                metrics.put("grossSales", grossSales);
                metrics.put("totalPromoDiscount", totalPromoDiscount);
                metrics.put("totalPointsDiscount", totalPointsDiscount);
                metrics.put("totalDiscounts", totalDiscounts);
                metrics.put("netSales", netSales);
                metrics.put("cogs", cogs);
                metrics.put("grossProfit", grossProfit);
                metrics.put("totalExpenses", totalExpenses);
                metrics.put("netProfit", netProfit);
                metrics.put("grossMargin", grossMargin);
                metrics.put("netMargin", netMargin);

                Map<String, Object> data = new HashMap<>();
                data.put("period", Map.of("start", start.toString(), "end", end.toString()));
                data.put("metrics", metrics);
                data.put("transactionsCount", transactions.size());
                data.put("expensesCount", expenses.size());

                return ResponseEntity.ok(Map.of("success", true, "data", data));
        }
}
