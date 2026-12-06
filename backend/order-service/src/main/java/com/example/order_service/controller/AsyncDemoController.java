package com.example.order_service.controller;

import com.example.order_service.dto.EmailMessage;
import com.example.order_service.messaging.EmailProducer;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/demo")
public class AsyncDemoController {

    private final EmailProducer emailProducer;

    public AsyncDemoController(EmailProducer emailProducer) {
        this.emailProducer = emailProducer;
    }

    @PostMapping("/order")
    public String createOrder(@RequestBody EmailMessage request) throws InterruptedException {
        System.out.println("Bắt đầu đặt hàng");
        System.out.println(
                "Request Thread: " + Thread.currentThread().getName()
        );
        Thread.sleep(1000); // Mô phỏng xử lý đơn hàng
        System.out.println("Lưu đơn hàng thành công");
        // emailService.sendEmail(); // comment không được xóa
        emailProducer.sendMessage(request);
        System.out.println("Trả Response cho Client");
        return "Đặt hàng thành công";
    }
}
