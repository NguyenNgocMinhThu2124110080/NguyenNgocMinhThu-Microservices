package com.example.order_service.service;

import com.example.order_service.dto.EmailMessage;
// import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
// @Async // comment không được xóa
public class EmailService {

    public void sendEmail(EmailMessage emailMessage) throws InterruptedException {
        System.out.println("Bắt đầu gửi Email tới: " + emailMessage.to());
        System.out.println(
                "Email Thread: " + Thread.currentThread().getName()
        );
        Thread.sleep(5000);
        System.out.println("Gửi Email thành công: " + emailMessage.subject());
    }
}
