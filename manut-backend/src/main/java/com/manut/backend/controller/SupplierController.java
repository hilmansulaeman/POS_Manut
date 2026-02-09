package com.manut.backend.controller;

import com.manut.backend.model.Supplier;
import com.manut.backend.payload.request.SupplierRequest;
import com.manut.backend.repository.StoreRepository;
import com.manut.backend.repository.SupplierRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/suppliers")
@RequiredArgsConstructor
public class SupplierController {

    private final SupplierRepository supplierRepository;
    private final StoreRepository storeRepository;

    @GetMapping
    public ResponseEntity<List<Supplier>> getSuppliers() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(supplierRepository.findByStoreId(userDetails.getStoreId()));
    }

    @PostMapping
    public ResponseEntity<Supplier> createSupplier(@RequestBody SupplierRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();

        Supplier supplier = new Supplier();
        supplier.setName(request.getName());
        supplier.setContactName(request.getContactName());
        supplier.setEmail(request.getEmail());
        supplier.setPhone(request.getPhone());
        supplier.setAddress(request.getAddress());
        supplier.setIsActive(true);
        supplier.setStore(storeRepository.getReferenceById(userDetails.getStoreId()));

        return ResponseEntity.ok(supplierRepository.save(supplier));
    }
}
