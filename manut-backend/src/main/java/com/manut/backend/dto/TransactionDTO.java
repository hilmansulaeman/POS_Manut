package com.manut.backend.dto;

import com.manut.backend.model.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Data
public class TransactionDTO {
    private Integer id;
    private String transactionNo;
    private BigDecimal subtotal;
    private BigDecimal discount;
    private BigDecimal tax;
    private BigDecimal total;
    private TransactionStatus status;
    private PaymentMethod paymentMethod;
    private PaymentStatus paymentStatus;
    private LocalDateTime createdAt;
    
    // Nested objects with minimal info
    private CustomerInfo customer;
    private CashierInfo cashier;
    private PaymentInfo payment;
    private List<TransactionItemInfo> items;
    
    @Data
    public static class CustomerInfo {
        private Integer id;
        private String name;
        private String phone;
    }
    
    @Data
    public static class CashierInfo {
        private Integer id;
        private String name;
    }
    
    @Data
    public static class PaymentInfo {
        private PaymentMethod method;
        private PaymentStatus status;
        private String metadata;
    }
    
    @Data
    public static class TransactionItemInfo {
        private Integer id;
        private Integer quantity;
        private BigDecimal price;
        private BigDecimal subtotal;
        private ProductInfo product;
    }
    
    @Data
    public static class ProductInfo {
        private Integer id;
        private String name;
        private String sku;
    }
    
    public static TransactionDTO fromEntity(Transaction transaction) {
        TransactionDTO dto = new TransactionDTO();
        dto.setId(transaction.getId());
        dto.setTransactionNo(transaction.getTransactionNo());
        dto.setSubtotal(transaction.getSubtotal());
        dto.setDiscount(transaction.getDiscount());
        dto.setTax(transaction.getTax());
        dto.setTotal(transaction.getTotal());
        dto.setStatus(transaction.getStatus());
        dto.setPaymentMethod(transaction.getPaymentMethod());
        dto.setPaymentStatus(transaction.getPaymentStatus());
        dto.setCreatedAt(transaction.getCreatedAt());
        
        // Map customer
        if (transaction.getCustomer() != null) {
            CustomerInfo customerInfo = new CustomerInfo();
            customerInfo.setId(transaction.getCustomer().getId());
            customerInfo.setName(transaction.getCustomer().getName());
            customerInfo.setPhone(transaction.getCustomer().getPhone());
            dto.setCustomer(customerInfo);
        }
        
        // Map cashier
        if (transaction.getCashier() != null) {
            CashierInfo cashierInfo = new CashierInfo();
            cashierInfo.setId(transaction.getCashier().getId());
            cashierInfo.setName(transaction.getCashier().getName());
            dto.setCashier(cashierInfo);
        }
        
        // Map payment
        if (transaction.getPayment() != null) {
            PaymentInfo paymentInfo = new PaymentInfo();
            paymentInfo.setMethod(transaction.getPayment().getMethod());
            paymentInfo.setStatus(transaction.getPayment().getStatus());
            paymentInfo.setMetadata(transaction.getPayment().getMetadata());
            dto.setPayment(paymentInfo);
        }
        
        // Map items
        if (transaction.getItems() != null) {
            dto.setItems(transaction.getItems().stream().map(item -> {
                TransactionItemInfo itemInfo = new TransactionItemInfo();
                itemInfo.setId(item.getId());
                itemInfo.setQuantity(item.getQuantity());
                itemInfo.setPrice(item.getPrice());
                itemInfo.setSubtotal(item.getSubtotal());
                
                if (item.getProduct() != null) {
                    ProductInfo productInfo = new ProductInfo();
                    productInfo.setId(item.getProduct().getId());
                    productInfo.setName(item.getProduct().getName());
                    productInfo.setSku(item.getProduct().getSku());
                    itemInfo.setProduct(productInfo);
                }
                
                return itemInfo;
            }).collect(Collectors.toList()));
        }
        
        return dto;
    }
}
