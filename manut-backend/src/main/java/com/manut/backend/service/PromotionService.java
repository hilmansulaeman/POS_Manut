package com.manut.backend.service;

import com.manut.backend.model.Promotion;
import com.manut.backend.model.Store;
import com.manut.backend.payload.request.PromotionRequest;
import com.manut.backend.repository.PromotionRepository;
import com.manut.backend.repository.StoreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class PromotionService {

    private final PromotionRepository promotionRepository;
    private final StoreRepository storeRepository;

    public Promotion createPromotion(Integer storeId, PromotionRequest request) {
        Store store = storeRepository.getReferenceById(storeId);

        Promotion promotion = new Promotion();
        promotion.setName(request.getName());
        promotion.setCode(request.getCode());
        promotion.setType(request.getType());
        promotion.setDescription(request.getDescription());
        promotion.setMinPurchase(request.getMinPurchase());
        promotion.setStartDate(request.getStartDate() != null ? request.getStartDate() : LocalDateTime.now());
        promotion.setEndDate(request.getEndDate());
        promotion.setDiscountValue(request.getDiscountValue());
        promotion.setDiscountType(request.getDiscountType());
        promotion.setMaxDiscount(request.getMaxDiscount());
        promotion.setBuyQuantity(request.getBuyQuantity());
        promotion.setGetQuantity(request.getGetQuantity());
        promotion.setIsActive(true);
        promotion.setStore(store);

        return promotionRepository.save(promotion);
    }

    public void deletePromotion(Integer id, Integer storeId) {
        Promotion promotion = promotionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Promotion not found"));
        
        // Security check: ensure promotion belongs to the user's store
        Integer promotionStoreId = promotion.getStore().getId();
        if (!promotionStoreId.equals(storeId)) {
            throw new RuntimeException("Unauthorized: Cannot delete promotion from another store");
        }
        
        promotionRepository.delete(promotion);
    }
}
