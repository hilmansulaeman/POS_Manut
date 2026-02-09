package com.manut.backend.controller;

import com.manut.backend.model.Category;
import com.manut.backend.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @GetMapping("/categories")
    public List<Category> getCategories() {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return categoryService.getCategoriesByStore(userDetails.getStoreId());
    }

    @PostMapping("/categories")
    public ResponseEntity<Category> createCategory(@RequestBody Category category) {
        com.manut.backend.security.services.UserDetailsImpl userDetails = (com.manut.backend.security.services.UserDetailsImpl) org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return ResponseEntity.ok(categoryService.createCategory(userDetails.getStoreId(), category));
    }

    // Get Categories by Store: GET /api/stores/{storeId}/categories
    @GetMapping("/stores/{storeId}/categories")
    public List<Category> getCategoriesByStore(@PathVariable Integer storeId) {
        return categoryService.getCategoriesByStore(storeId);
    }

    // Get specific category: GET /api/categories/{id}
    @GetMapping("/categories/{id}")
    public ResponseEntity<Category> getCategoryById(@PathVariable Integer id) {
        return ResponseEntity.ok(categoryService.getCategoryById(id));
    }

    // Create Category: POST /api/stores/{storeId}/categories
    @PostMapping("/stores/{storeId}/categories")
    public ResponseEntity<Category> createCategory(@PathVariable Integer storeId, @RequestBody Category category) {
        return ResponseEntity.ok(categoryService.createCategory(storeId, category));
    }

    // Update Category: PUT /api/categories/{id}
    @PutMapping("/categories/{id}")
    public ResponseEntity<Category> updateCategory(@PathVariable Integer id, @RequestBody Category categoryDetails) {
        return ResponseEntity.ok(categoryService.updateCategory(id, categoryDetails));
    }

    // Delete Category: DELETE /api/categories/{id}
    @DeleteMapping("/categories/{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable Integer id) {
        categoryService.deleteCategory(id);
        return ResponseEntity.ok().build();
    }
}
