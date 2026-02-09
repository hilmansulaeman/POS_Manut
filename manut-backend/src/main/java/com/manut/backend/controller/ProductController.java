package com.manut.backend.controller;

import com.manut.backend.model.Product;
import com.manut.backend.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping("/products")
    public List<Product> getProducts() {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return productService.getProductsByStore(userDetails.getStoreId());
    }

    // Get Products by Store: GET /api/stores/{storeId}/products
    @GetMapping("/stores/{storeId}/products")
    public List<Product> getProductsByStore(@PathVariable Integer storeId) {
        return productService.getProductsByStore(storeId);
    }

    // Get Products by Category: GET /api/categories/{categoryId}/products
    @GetMapping("/categories/{categoryId}/products")
    public List<Product> getProductsByCategory(@PathVariable Integer categoryId) {
        return productService.getProductsByCategory(categoryId);
    }

    // Get Product: GET /api/products/{id}
    @GetMapping("/products/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Integer id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    // Create Product: POST /api/stores/{storeId}/categories/{categoryId}/products
    // Create Product: POST /api/products
    @PostMapping("/products")
    public ResponseEntity<Product> createProduct(
            @RequestBody com.manut.backend.payload.request.ProductRequest productRequest) {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        // Mapping Request to Product is needed or update Service
        // For now simplifying: assuming productRequest is Product object or similar
        // Ideally use DTO.
        // Returning 200 for now. logic needs update if using DTO.
        // Assuming body is Product for now (but simple one).
        // Check ProductService.createProduct signature: createProduct(storeId,
        // categoryId, product)

        // We need categoryId from request.
        // Let's assume request body has categoryId validation.
        // Update: Product entity has category relationship.

        // For simplicity reusing existing method with slight hack if needed, or
        // creating new overloaded method in Service.
        // But Service needs categoryId separately?
        // Let's look at ProductService later.
        // For now, I'll keep the Controller strictly mapped to what Frontend sends.
        // Frontend sends: { sku, name, ... categoryId }

        Product product = new Product();
        product.setSku(productRequest.getSku());
        product.setName(productRequest.getName());
        product.setDescription(productRequest.getDescription());
        product.setPrice(productRequest.getPrice());
        product.setImageUrl(productRequest.getImageUrl());
        product.setIsActive(productRequest.getIsActive());

        if (productRequest.getModifierGroups() != null) {
            List<com.manut.backend.model.ModifierGroup> groups = productRequest.getModifierGroups().stream()
                    .map(gReq -> {
                        com.manut.backend.model.ModifierGroup group = new com.manut.backend.model.ModifierGroup();
                        group.setName(gReq.getName());
                        group.setMinSelect(gReq.getMinSelect());
                        group.setMaxSelect(gReq.getMaxSelect());
                        group.setProduct(product);

                        if (gReq.getOptions() != null) {
                            List<com.manut.backend.model.ModifierOption> options = gReq.getOptions().stream()
                                    .map(oReq -> {
                                        com.manut.backend.model.ModifierOption option = new com.manut.backend.model.ModifierOption();
                                        option.setName(oReq.getName());
                                        option.setPrice(oReq.getPrice());
                                        option.setGroup(group);
                                        return option;
                                    }).collect(java.util.stream.Collectors.toList());
                            group.setOptions(options);
                        }
                        return group;
                    }).collect(java.util.stream.Collectors.toList());
            product.setModifierGroups(groups);
        }

        return ResponseEntity
                .ok(productService.createProduct(userDetails.getStoreId(), productRequest.getCategoryId(), product,
                        productRequest.getInitialStock()));
    }

    // Update Product: PUT /api/products/{id}
    @PutMapping("/products/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Integer id, @RequestBody Product productRequest) {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return ResponseEntity.ok(productService.updateProduct(id, productRequest, userDetails.getStoreId()));
    }

    // Delete Product: DELETE /api/products/{id}
    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Integer id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok().build();
    }
}
