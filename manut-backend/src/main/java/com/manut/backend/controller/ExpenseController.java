package com.manut.backend.controller;

import com.manut.backend.model.Expense;
import com.manut.backend.payload.request.ExpenseRequest;
import com.manut.backend.repository.ExpenseRepository;
import com.manut.backend.repository.StoreRepository;
import com.manut.backend.repository.UserRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseRepository expenseRepository;
    private final StoreRepository storeRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<Expense>> getExpenses() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(expenseRepository.findByStoreIdOrderByDateDesc(userDetails.getStoreId()));
    }

    @PostMapping
    public ResponseEntity<Expense> createExpense(@RequestBody ExpenseRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();

        Expense expense = new Expense();
        expense.setCategory(request.getCategory());
        expense.setAmount(request.getAmount());
        expense.setNotes(request.getNotes());
        expense.setReceiptUrl(request.getReceiptUrl());

        expense.setStore(storeRepository.getReferenceById(userDetails.getStoreId()));
        expense.setUser(userRepository.getReferenceById(userDetails.getId()));

        return ResponseEntity.ok(expenseRepository.save(expense));
    }
}
