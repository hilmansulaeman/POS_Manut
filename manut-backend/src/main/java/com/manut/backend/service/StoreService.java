package com.manut.backend.service;

import com.manut.backend.exception.ResourceNotFoundException;
import com.manut.backend.model.Store;
import com.manut.backend.repository.StoreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class StoreService {

    private final StoreRepository storeRepository;

    public List<Store> getAllStores() {
        return storeRepository.findAll();
    }

    public Store getStoreById(Integer id) {
        return storeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found with id: " + id));
    }

    @Transactional
    public Store createStore(Store store) {
        // Business logic validations can go here
        return storeRepository.save(store);
    }

    @Transactional
    public Store updateStore(Integer id, Store storeDetails) {
        Store store = getStoreById(id);

        store.setName(storeDetails.getName());
        store.setAddress(storeDetails.getAddress());
        store.setPhone(storeDetails.getPhone());
        store.setLogoUrl(storeDetails.getLogoUrl());
        store.setCurrencySymbol(storeDetails.getCurrencySymbol());
        store.setCurrencyCode(storeDetails.getCurrencyCode());
        store.setTaxRate(storeDetails.getTaxRate());
        store.setTaxEnabled(storeDetails.getTaxEnabled());
        store.setReceiptHeader(storeDetails.getReceiptHeader());
        store.setReceiptFooter(storeDetails.getReceiptFooter());

        return storeRepository.save(store);
    }

    @Transactional
    public void deleteStore(Integer id) {
        Store store = getStoreById(id);
        storeRepository.delete(store);
    }
}
