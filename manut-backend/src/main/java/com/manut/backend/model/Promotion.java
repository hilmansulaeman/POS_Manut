package com.manut.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.ToString;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "promotion")
public class Promotion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private String name;

    @Column(unique = true)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PromotionType type;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(precision = 10, scale = 2)
    private BigDecimal minPurchase;

    private LocalDateTime startDate;
    private LocalDateTime endDate;

    private Boolean isActive; // Default true

    @Column(precision = 10, scale = 2)
    private BigDecimal discountValue;

    @Enumerated(EnumType.STRING)
    private DiscountType discountType; // Default FIXED

    @Column(precision = 10, scale = 2)
    private BigDecimal maxDiscount;

    private Integer buyQuantity;
    private Integer getQuantity;

    @Column(name = "storeId", insertable = false, updatable = false)
    private Integer storeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "storeId", nullable = false)
    @ToString.Exclude
    private Store store;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    // Relationships
    // products (@ManyToMany) - Needs a join table or implied via mappedBy?
    // Prisma uses implicit many-to-many usually, but here schema says:
    // products Product[] @relation("ProductPromotions")
    // This implies a join table "_ProductPromotions" (hidden in Prisma).
    // In JPA we need @ManyToMany with @JoinTable.

    // transactions
}
