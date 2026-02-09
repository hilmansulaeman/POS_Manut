package com.manut.backend.service;

import com.manut.backend.exception.ResourceNotFoundException;
import com.manut.backend.model.Category;
import com.manut.backend.model.Product;
import com.manut.backend.model.Store;
import com.manut.backend.repository.CategoryRepository;
import com.manut.backend.repository.ProductRepository;
import com.manut.backend.repository.StoreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final StoreRepository storeRepository;
    private final CategoryRepository categoryRepository;

    public List<Product> getProductsByStore(Integer storeId) {
        return productRepository.findByStoreId(storeId);
    }

    public List<Product> getProductsByCategory(Integer categoryId) {
        return productRepository.findByCategoryId(categoryId);
    }

    public Product getProductById(Integer id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    private final com.manut.backend.repository.InventoryRepository inventoryRepository;

    @Transactional
    public Product createProduct(Integer storeId, Integer categoryId, Product product, Integer initialStock) {
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found with id: " + storeId));

        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));

        product.setStore(store);
        product.setCategory(category);

        Product savedProduct = productRepository.save(product);

        // Initialize inventory record
        com.manut.backend.model.Inventory inventory = new com.manut.backend.model.Inventory();
        inventory.setStore(store);
        inventory.setProduct(savedProduct);
        inventory.setQuantity(initialStock != null ? initialStock : 0);
        inventory.setMinStock(5);
        inventoryRepository.save(inventory);

        return savedProduct;
    }

    @Transactional
    public Product updateProduct(Integer id, Product productDetails, Integer storeId) {
        Product product = getProductById(id);

        product.setName(productDetails.getName());
        product.setDescription(productDetails.getDescription());
        product.setPrice(productDetails.getPrice());
        product.setCostPrice(productDetails.getCostPrice());
        product.setSku(productDetails.getSku());
        product.setImageUrl(productDetails.getImageUrl());
        product.setIsActive(productDetails.getIsActive());

        // Update Category if changed
        if (productDetails.getCategoryId() != null) {
            Category category = categoryRepository.findById(productDetails.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Category not found with id: " + productDetails.getCategoryId()));
            product.setCategory(category);
        }

        // Update Stock if provided in the details
        if (productDetails.getInventory() != null && !productDetails.getInventory().isEmpty()) {
            for (com.manut.backend.model.Inventory invDetails : productDetails.getInventory()) {
                if (invDetails.getQuantity() != null) {
                    com.manut.backend.model.Inventory inventory = inventoryRepository
                            .findByStoreIdAndProductId(storeId, product.getId())
                            .orElseGet(() -> {
                                com.manut.backend.model.Inventory newInv = new com.manut.backend.model.Inventory();
                                Store store = product.getStore();
                                if (store == null) {
                                    store = storeRepository.findById(storeId).orElse(null);
                                }
                                newInv.setStore(store);
                                newInv.setProduct(product);
                                newInv.setMinStock(5);
                                return newInv;
                            });
                    inventory.setQuantity(invDetails.getQuantity());
                    inventoryRepository.save(inventory);
                }
            }
        }

        // Update Modifier Groups
        if (productDetails.getModifierGroups() != null) {
            if (product.getModifierGroups() == null) {
                product.setModifierGroups(new java.util.ArrayList<>());
            } else {
                product.getModifierGroups().clear();
            }

            for (com.manut.backend.model.ModifierGroup gDetails : productDetails.getModifierGroups()) {
                gDetails.setProduct(product);
                if (gDetails.getOptions() != null) {
                    for (com.manut.backend.model.ModifierOption oDetails : gDetails.getOptions()) {
                        oDetails.setGroup(gDetails);
                    }
                }
                product.getModifierGroups().add(gDetails);
            }
        }

        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Integer id) {
        Product product = getProductById(id);
        productRepository.delete(product);
    }
}
