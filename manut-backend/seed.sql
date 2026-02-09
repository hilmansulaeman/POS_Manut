-- Insert Store
INSERT INTO "Store" (name, address, phone, "currencyCode", "currencySymbol", "taxEnabled", "taxRate", "isActive", "createdAt", "updatedAt")
VALUES ('Manut Kopi', 'Jl. Kaliurang Km 5.5', '08123456789', 'IDR', 'Rp', true, 11.0, true, NOW(), NOW());

-- Insert Users
INSERT INTO "User" (name, email, password, role, "storeId", "isActive", "createdAt", "updatedAt")
VALUES 
('Admin Manut', 'admin@manut.com', 'admin123', 'ADMIN', 2, true, NOW(), NOW()),
('Cashier 1', 'cashier@manut.com', 'cashier123', 'CASHIER', 2, true, NOW(), NOW()),
('Kasir Manut', 'kasir@manut.com', 'kasir123', 'CASHIER', 2, true, NOW(), NOW());
