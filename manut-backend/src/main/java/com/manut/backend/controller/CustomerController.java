package com.manut.backend.controller;

import com.manut.backend.model.Customer;
import com.manut.backend.payload.request.CustomerRequest;
import com.manut.backend.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

    private final CustomerRepository customerRepository;

    private record CustomerSummary(Integer id, String name, String phone, String email, Boolean isBlocked) {
    }

    private CustomerSummary toSummary(Customer customer) {
        return new CustomerSummary(
                customer.getId(),
                customer.getName(),
                customer.getPhone(),
                customer.getEmail(),
                customer.getIsBlocked()
        );
    }

    @GetMapping
    public ResponseEntity<List<CustomerSummary>> getAllCustomers() {
        List<CustomerSummary> customers = customerRepository.findAll()
                .stream()
                .map(this::toSummary)
                .collect(Collectors.toList());

        return ResponseEntity.ok(customers);
    }

    @GetMapping("/search")
        public ResponseEntity<List<CustomerSummary>> searchCustomers(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String phone
        ) {
        String searchTerm = query != null ? query : phone;

        if (searchTerm == null || searchTerm.trim().isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        String normalized = searchTerm.trim();
        List<CustomerSummary> customers = customerRepository
            .findByNameContainingIgnoreCaseOrPhoneContainingOrEmailContainingIgnoreCase(
                normalized,
                normalized,
                normalized
            )
            .stream()
            .map(this::toSummary)
            .collect(Collectors.toList());

        return ResponseEntity.ok(customers);
    }

    @PostMapping
    public ResponseEntity<Customer> createCustomer(@RequestBody CustomerRequest request) {
        Customer customer = new Customer();
        customer.setName(request.getName());
        customer.setPhone(request.getPhone());
        customer.setEmail(request.getEmail());
        customer.setIsBlocked(false);
        // Password/Hashing omitted for basic CRM usage unless customer login is needed
        // immediately

        return ResponseEntity.ok(customerRepository.save(customer));
    }
}
