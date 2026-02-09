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

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
@Table(name = "\"user\"")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "VARCHAR(20) DEFAULT 'STAFF'")
    private UserRole role;

    @Column(name = "store_id", insertable = false, updatable = false)
    private Integer storeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id")
    @ToString.Exclude
    @JsonIgnore
    private Store store;

    @Column(name = "is_active")
    private Boolean isActive; // Default true

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "cashier")
    @ToString.Exclude
    @JsonIgnore
    private List<Transaction> transactions;

    @OneToMany(mappedBy = "user")
    @ToString.Exclude
    @JsonIgnore
    private List<AuditLog> auditLogs;

    @OneToMany(mappedBy = "cashier")
    @ToString.Exclude
    @JsonIgnore
    private List<Shift> shifts;

    @OneToMany(mappedBy = "createdByUser")
    @ToString.Exclude
    @JsonIgnore
    private List<Refund> refundsProcessed;

    @OneToMany(mappedBy = "createdByUser")
    @ToString.Exclude
    @JsonIgnore
    private List<StockMovement> createdStockMovements;

    @OneToMany(mappedBy = "createdByUser")
    @ToString.Exclude
    @JsonIgnore
    private List<PurchaseOrder> createdPurchaseOrders;

    @OneToMany(mappedBy = "user")
    @ToString.Exclude
    @JsonIgnore
    private List<Expense> expenses;
}
