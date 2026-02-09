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
@JsonIgnoreProperties({ "hibernateLazyInitializer", "handler" })
@Table(name = "store") // Quoting removed to match actual DB table name
public class Store {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    private String name;
    private String address;
    private String phone;
    @Column(name = "logo_url")
    private String logoUrl;
    @Column(name = "receipt_header")
    private String receiptHeader;
    @Column(name = "receipt_footer")
    private String receiptFooter;

    @Column(name = "tax_rate", precision = 5, scale = 2)
    private BigDecimal taxRate; // Default 0 in DB

    @Column(name = "tax_enabled")
    private Boolean taxEnabled; // Default false

    @Column(name = "currency_symbol")
    private String currencySymbol; // Default "Rp"
    @Column(name = "currency_code")
    private String currencyCode; // Default "IDR"

    @Column(name = "is_active")
    private Boolean isActive; // Default true

    @CreationTimestamp
    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Relationships
    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<User> users;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Category> categories;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Product> products;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Inventory> inventory;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Transaction> transactions;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Shift> shifts;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<StockMovement> stockMovements;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Expense> expenses;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Promotion> promotions;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<Supplier> suppliers;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<PurchaseOrder> purchaseOrders;

    @OneToMany(mappedBy = "store")
    @ToString.Exclude
    @JsonIgnore
    private List<AppTable> tables;
}
