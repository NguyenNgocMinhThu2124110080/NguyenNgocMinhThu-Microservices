package com.example.payment_debt_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class PaymentDebtServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(PaymentDebtServiceApplication.class, args);
    }
}
