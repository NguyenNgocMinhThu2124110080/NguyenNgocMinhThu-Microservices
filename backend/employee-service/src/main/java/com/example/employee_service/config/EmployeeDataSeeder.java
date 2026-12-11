package com.example.employee_service.config;

import com.example.employee_service.entity.Attendance;
import com.example.employee_service.entity.Employee;
import com.example.employee_service.entity.ShiftRegistration;
import com.example.employee_service.entity.WorkShift;
import com.example.employee_service.repository.AttendanceRepository;
import com.example.employee_service.repository.EmployeeRepository;
import com.example.employee_service.repository.ShiftRegistrationRepository;
import com.example.employee_service.repository.WorkShiftRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Component
public class EmployeeDataSeeder implements CommandLineRunner {

    private final WorkShiftRepository shiftRepository;
    private final EmployeeRepository employeeRepository;
    private final ShiftRegistrationRepository registrationRepository;
    private final AttendanceRepository attendanceRepository;

    public EmployeeDataSeeder(
            WorkShiftRepository shiftRepository,
            EmployeeRepository employeeRepository,
            ShiftRegistrationRepository registrationRepository,
            AttendanceRepository attendanceRepository) {
        this.shiftRepository = shiftRepository;
        this.employeeRepository = employeeRepository;
        this.registrationRepository = registrationRepository;
        this.attendanceRepository = attendanceRepository;
    }

    @Override
    public void run(String... args) {
        if (shiftRepository.count() == 0) {
            WorkShift s1 = new WorkShift();
            s1.setName("Ca Sáng");
            s1.setStartTime(LocalTime.of(7, 0));
            s1.setEndTime(LocalTime.of(12, 0));
            s1.setRequiredStaff(2);
            s1.setDescription("Mở cửa & sắp xếp hàng hóa buổi sáng");
            shiftRepository.save(s1);

            WorkShift s2 = new WorkShift();
            s2.setName("Ca Chiều");
            s2.setStartTime(LocalTime.of(12, 0));
            s2.setEndTime(LocalTime.of(17, 0));
            s2.setRequiredStaff(2);
            s2.setDescription("Bán hàng & nhận hàng nhập buổi chiều");
            shiftRepository.save(s2);

            WorkShift s3 = new WorkShift();
            s3.setName("Ca Tối");
            s3.setStartTime(LocalTime.of(17, 0));
            s3.setEndTime(LocalTime.of(22, 0));
            s3.setRequiredStaff(3);
            s3.setDescription("Cao điểm tối & kiểm kho cuối ngày");
            shiftRepository.save(s3);
        }

        if (employeeRepository.count() > 0) return;

        Employee e1 = new Employee();
        e1.setCode("NV001");
        e1.setFullName("Nguyễn Ngọc Minh Thư");
        e1.setPhone("0901234567");
        e1.setEmail("minhthu@mithoramart.vn");
        e1.setRole("MANAGER");
        e1.setContractType("FULL_TIME");
        e1.setHourlyRate(BigDecimal.valueOf(45000));
        e1.setMonthlySalary(BigDecimal.valueOf(12000000));
        Employee savedE1 = employeeRepository.save(e1);

        Employee e2 = new Employee();
        e2.setCode("NV002");
        e2.setFullName("Lê Hoàng Nam");
        e2.setPhone("0908881122");
        e2.setEmail("namle@mithoramart.vn");
        e2.setRole("STAFF");
        e2.setContractType("PART_TIME");
        e2.setHourlyRate(BigDecimal.valueOf(30000));
        e2.setMonthlySalary(BigDecimal.ZERO);
        Employee savedE2 = employeeRepository.save(e2);

        Employee e3 = new Employee();
        e3.setCode("NV003");
        e3.setFullName("Phạm Thảo Vy");
        e3.setPhone("0907773344");
        e3.setEmail("vypham@mithoramart.vn");
        e3.setRole("CASHIER");
        e3.setContractType("PART_TIME");
        e3.setHourlyRate(BigDecimal.valueOf(32000));
        e3.setMonthlySalary(BigDecimal.ZERO);
        Employee savedE3 = employeeRepository.save(e3);

        WorkShift morning = shiftRepository.findAll().stream().findFirst().orElse(null);
        if (morning != null) {
            ShiftRegistration r1 = new ShiftRegistration();
            r1.setEmployeeId(savedE2.getId());
            r1.setEmployeeName(savedE2.getFullName());
            r1.setShiftId(morning.getId());
            r1.setShiftName(morning.getName() + " (07:00-12:00)");
            r1.setWorkDate(LocalDate.now());
            r1.setStatus("APPROVED");
            registrationRepository.save(r1);

            ShiftRegistration r2 = new ShiftRegistration();
            r2.setEmployeeId(savedE3.getId());
            r2.setEmployeeName(savedE3.getFullName());
            r2.setShiftId(morning.getId());
            r2.setShiftName(morning.getName() + " (07:00-12:00)");
            r2.setWorkDate(LocalDate.now().plusDays(1));
            r2.setStatus("PENDING");
            registrationRepository.save(r2);

            Attendance att = new Attendance();
            att.setEmployeeId(savedE2.getId());
            att.setEmployeeName(savedE2.getFullName());
            att.setWorkDate(LocalDate.now().minusDays(1));
            att.setShiftId(morning.getId());
            att.setShiftName(morning.getName());
            att.setCheckInTime(LocalTime.of(7, 5));
            att.setCheckOutTime(LocalTime.of(12, 30));
            att.setLateMinutes(5);
            att.setOvertimeHours(0.5);
            att.setWorkedHours(5.42);
            att.setStatus("COMPLETED");
            att.setNote("Hoàn thành ca mẫu");
            attendanceRepository.save(att);

            Attendance attFull = new Attendance();
            attFull.setEmployeeId(savedE1.getId());
            attFull.setEmployeeName(savedE1.getFullName());
            attFull.setWorkDate(LocalDate.now().minusDays(1));
            attFull.setShiftId(morning.getId());
            attFull.setShiftName(morning.getName());
            attFull.setCheckInTime(LocalTime.of(7, 0));
            attFull.setCheckOutTime(LocalTime.of(17, 0));
            attFull.setWorkedHours(10.0);
            attFull.setStatus("COMPLETED");
            attendanceRepository.save(attFull);
        }
    }
}
