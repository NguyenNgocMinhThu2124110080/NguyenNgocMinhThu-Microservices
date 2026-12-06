package com.example.inventory_service.messaging;

import com.example.inventory_service.config.RabbitMQConfig;
import com.example.inventory_service.dto.OrderStockMessage;
import com.example.inventory_service.service.InventoryService;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consumer lắng nghe hàng đợi inventory.queue trên RabbitMQ.
 * Khi Order Service gửi message tạo đơn mới sang, class này tự động nhận
 * JSON -> chuyển thành OrderStockMessage -> gọi nghiệp vụ trừ tồn kho.
 */
@Component
public class InventoryConsumer {

    private final InventoryService inventoryService;

    public InventoryConsumer(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    /**
     * Hàm xử lý chính mỗi khi có message mới vào inventory.queue.
     */
    @RabbitListener(queues = RabbitMQConfig.INVENTORY_QUEUE)
    public void receiveDeductStockMessage(OrderStockMessage message) {
        // In tên Thread giúp quan sát thứ tự xử lý khi gửi nhiều request đồng thời (Test 4)
        System.out.println("====================================================");
        System.out.println("[InventoryConsumer] Thread: " + Thread.currentThread().getName());
        System.out.println("[InventoryConsumer] Nhận yêu cầu xuất kho: " + message);

        try {
            // Kiểm tra dữ liệu hợp lệ và thực hiện trừ tồn kho trong database inventory_db
            inventoryService.deductStockForOrder(message);
            System.out.println("[InventoryConsumer] Đã trừ tồn kho thành công cho đơn #" + message.orderId());
        } catch (Exception ex) {
            // In lỗi rõ ràng khi message thiếu dữ liệu / số lượng âm / không đủ tồn (Test 5)
            System.err.println("[InventoryConsumer] Lỗi xử lý message xuất kho: " + ex.getMessage());
            // Ném AmqpRejectAndDontRequeueException để RabbitMQ loại bỏ message lỗi,
            // tránh đẩy lại vào queue gây vòng lặp xử lý vô hạn
            throw new AmqpRejectAndDontRequeueException(ex.getMessage(), ex);
        }
    }
}
