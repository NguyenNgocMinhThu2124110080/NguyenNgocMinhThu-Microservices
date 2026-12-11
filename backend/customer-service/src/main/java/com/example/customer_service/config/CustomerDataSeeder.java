package com.example.customer_service.config;

import com.example.customer_service.entity.Customer;
import com.example.customer_service.entity.PointRule;
import com.example.customer_service.entity.PointTransaction;
import com.example.customer_service.repository.CustomerRepository;
import com.example.customer_service.repository.PointRuleRepository;
import com.example.customer_service.repository.PointTransactionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Component
public class CustomerDataSeeder implements CommandLineRunner {

    private final CustomerRepository customerRepository;
    private final PointRuleRepository ruleRepository;
    private final PointTransactionRepository transactionRepository;

    public CustomerDataSeeder(
            CustomerRepository customerRepository,
            PointRuleRepository ruleRepository,
            PointTransactionRepository transactionRepository) {
        this.customerRepository = customerRepository;
        this.ruleRepository = ruleRepository;
        this.transactionRepository = transactionRepository;
    }

    @Override
    public void run(String... args) {
        if (ruleRepository.count() == 0) {
            ruleRepository.save(new PointRule());
        }
        if (customerRepository.count() > 0) return;

        Customer c1 = new Customer();
        c1.setFullName("Nguyễn Ngọc Minh Thư");
        c1.setPhone("0901234567");
        c1.setEmail("minhthu@mithoramart.vn");
        c1.setAddress("123 Lê Lợi, Quận 1, TP.HCM");
        c1.setPoints(50);
        c1.setTotalSpent(BigDecimal.valueOf(1250000));
        c1.setTier("SILVER");
        Customer saved1 = customerRepository.save(c1);

        PointTransaction tx = new PointTransaction();
        tx.setCustomerId(saved1.getId());
        tx.setCustomerName(saved1.getFullName());
        tx.setType("ADJUST");
        tx.setPointsChange(50);
        tx.setBalanceAfter(50);
        tx.setNote("Điểm chào mừng thành viên MITHORA MART");
        tx.setCreatedAt(LocalDateTime.now());
        transactionRepository.save(tx);

        Customer c2 = new Customer();
        c2.setFullName("Trần Quốc Bảo");
        c2.setPhone("0912345678");
        c2.setEmail("quocbao@gmail.com");
        c2.setAddress("45 Nguyễn Huệ, Quận 1, TP.HCM");
        c2.setPoints(20);
        c2.setTotalSpent(BigDecimal.valueOf(350000));
        c2.setTier("STANDARD");
        customerRepository.save(c2);
    }
}
