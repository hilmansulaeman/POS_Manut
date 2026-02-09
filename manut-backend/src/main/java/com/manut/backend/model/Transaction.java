package com.manut.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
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
@Table(name = "transaction")
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "transaction_no", unique = true, nullable = false)
    private String transactionNo;

    @Column(name = "customer_id", insertable = false, updatable = false)
    private Integer customerId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    @ToString.Exclude
    @JsonIgnore
    private Customer customer;

    @Column(name = "cashier_id", insertable = false, updatable = false)
    private Integer cashierId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cashier_id", nullable = false)
    @ToString.Exclude
    @JsonIgnore
    private User cashier;

    @Column(name = "store_id", insertable = false, updatable = false)
    private Integer storeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    @ToString.Exclude
    @JsonIgnore
    private Store store;

    @Column(precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(precision = 10, scale = 2)
    private BigDecimal discount; // Default 0

    @Column(precision = 10, scale = 2)
    private BigDecimal tax; // Default 0

    @Column(precision = 10, scale = 2)
    private BigDecimal total;

    @Column(name = "points_redeemed")
    private Integer pointsRedeemed; // Default 0

    @Column(name = "points_value", precision = 10, scale = 2)
    private BigDecimal pointsValue; // Default 0

    @Column(name = "promo_discount", precision = 10, scale = 2)
    private BigDecimal promoDiscount; // Default 0

    @Column(name = "promotion_id", insertable = false, updatable = false)
    private Integer promotionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "promotion_id")
    @ToString.Exclude
    private Promotion promotion;

    @Enumerated(EnumType.STRING)
    private TransactionStatus status; // Default COMPLETED

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method")
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status")
    private PaymentStatus paymentStatus;

    @Column(columnDefinition = "TEXT")
    private String note;

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "transaction", cascade = CascadeType.ALL)
    @ToString.Exclude
    @JsonIgnore
    private List<TransactionItem> items;

    @OneToOne(mappedBy = "transaction", cascade = CascadeType.ALL)
    @ToString.Exclude
    @JsonIgnore
    private Payment payment;

    @Column(name = "shift_id", insertable = false, updatable = false)
    private Integer shiftId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shift_id")
    @ToString.Exclude
    @JsonIgnore
    private Shift shift;

    @Column(name = "table_id", insertable = false, updatable = false)
    private Integer tableId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "table_id")
    @ToString.Exclude
    @JsonIgnore
    private AppTable table;

    // Refunds
    @OneToMany(mappedBy = "transaction")
    @ToString.Exclude
    @JsonIgnore
    private List<Refund> refunds;

    // LoyaltyLogs
    @OneToMany(mappedBy = "transaction")
    @ToString.Exclude
    @JsonIgnore
    private List<LoyaltyLog> loyaltyLogs;
}
