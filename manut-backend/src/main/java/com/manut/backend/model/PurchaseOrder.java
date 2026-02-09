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
import java.util.List;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "\"PurchaseOrder\"")
public class PurchaseOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(unique = true, nullable = false)
    private String poNumber;

    @Column(name = "storeId", insertable = false, updatable = false)
    private Integer storeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "storeId", nullable = false)
    @ToString.Exclude
    private Store store;

    @Column(name = "supplierId", insertable = false, updatable = false)
    private Integer supplierId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplierId", nullable = false)
    @ToString.Exclude
    private Supplier supplier;

    @Enumerated(EnumType.STRING)
    private POStatus status; // Default DRAFT

    @Column(precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp // or manual
    private LocalDateTime orderDate;

    private LocalDateTime expectedDate;
    private LocalDateTime receivedDate;

    @Enumerated(EnumType.STRING)
    private PaymentStatus paymentStatus; // Default UNPAID

    @Column(precision = 10, scale = 2)
    private BigDecimal paidAmount; // Default 0

    @OneToMany(mappedBy = "purchaseOrder")
    @ToString.Exclude
    private List<Expense> expenses;

    @OneToMany(mappedBy = "purchaseOrder", cascade = CascadeType.ALL)
    @ToString.Exclude
    private List<PurchaseOrderItem> items;

    @Column(name = "createdBy", insertable = false, updatable = false)
    private Integer createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "createdBy", nullable = false)
    @ToString.Exclude
    private User createdByUser;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;
}
