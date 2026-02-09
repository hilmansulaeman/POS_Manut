package com.manut.backend.config;

import com.manut.backend.model.Category;
import com.manut.backend.model.Product;
import com.manut.backend.model.Store;
import com.manut.backend.model.User;
import com.manut.backend.model.UserRole;
import com.manut.backend.repository.CategoryRepository;
import com.manut.backend.repository.ProductRepository;
import com.manut.backend.repository.StoreRepository;
import com.manut.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

        private final StoreRepository storeRepository;
        private final CategoryRepository categoryRepository;
        private final ProductRepository productRepository;
        private final UserRepository userRepository;

        @Override
        @Transactional
        public void run(String... args) throws Exception {
                if (storeRepository.count() == 0) {
                        System.out.println("Seeding data...");
                        seedData();
                        System.out.println("Data seeding completed.");
                }
        }

        private void seedData() {
                // Create Store
                Store store = Store.builder()
                                .name("Manut Kopi")
                                .address("Jl. Kaliurang Km 5.5")
                                .phone("08123456789")
                                .currencyCode("IDR")
                                .currencySymbol("Rp")
                                .taxEnabled(true)
                                .taxRate(new BigDecimal("11.0"))
                                .isActive(true)
                                .build();
                store = storeRepository.save(store);

                // Create Admin User
                User admin = User.builder()
                                .name("Admin Manut")
                                .email("admin@manut.com")
                                .password("admin123")
                                .role(UserRole.ADMIN)
                                .store(store)
                                .isActive(true)
                                .build();
                userRepository.save(admin);

                // Create Cashier User
                User cashier = User.builder()
                                .name("Cashier 1")
                                .email("cashier@manut.com")
                                .password("cashier123")
                                .role(UserRole.CASHIER)
                                .store(store)
                                .isActive(true)
                                .build();
                userRepository.save(cashier);

                // Create Kasir User (for login page demo)
                User kasir = User.builder()
                                .name("Kasir Manut")
                                .email("kasir@manut.com")
                                .password("kasir123")
                                .role(UserRole.CASHIER)
                                .store(store)
                                .isActive(true)
                                .build();
                userRepository.save(kasir);

                // Create Categories
                Category coffee = Category.builder()
                                .name("Coffee")
                                .slug("coffee")
                                .store(store)
                                .build();
                Category nonCoffee = Category.builder()
                                .name("Non-Coffee")
                                .slug("non-coffee")
                                .store(store)
                                .build();
                Category snacks = Category.builder()
                                .name("Snacks")
                                .slug("snacks")
                                .store(store)
                                .build();

                List<Category> savedCategories = categoryRepository.saveAll(List.of(coffee, nonCoffee, snacks));
                coffee = savedCategories.get(0);
                nonCoffee = savedCategories.get(1);
                snacks = savedCategories.get(2);

                // Create Products
                Product kopiSusu = Product.builder()
                                .name("Kopi Susu Manut")
                                .sku("COF-001")
                                .description("Kopi susu gula aren signature")
                                .price(new BigDecimal("25000"))
                                .costPrice(new BigDecimal("15000"))
                                .store(store)
                                .category(coffee)
                                .isActive(true)
                                .build();

                Product latte = Product.builder()
                                .name("Cafe Latte")
                                .sku("COF-002")
                                .description("Espresso with steamed milk")
                                .price(new BigDecimal("28000"))
                                .costPrice(new BigDecimal("18000"))
                                .store(store)
                                .category(coffee)
                                .isActive(true)
                                .build();

                Product matcha = Product.builder()
                                .name("Matcha Latte")
                                .sku("NC-001")
                                .description("Premium matcha with milk")
                                .price(new BigDecimal("30000"))
                                .costPrice(new BigDecimal("20000"))
                                .store(store)
                                .category(nonCoffee)
                                .isActive(true)
                                .build();

                Product croissant = Product.builder()
                                .name("Butter Croissant")
                                .sku("SNK-001")
                                .description("Flaky buttery pastry")
                                .price(new BigDecimal("18000"))
                                .costPrice(new BigDecimal("10000"))
                                .store(store)
                                .category(snacks)
                                .isActive(true)
                                .build();

                productRepository.saveAll(List.of(kopiSusu, latte, matcha, croissant));
        }
}
