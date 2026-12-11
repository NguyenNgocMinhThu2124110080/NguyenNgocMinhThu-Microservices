package com.example.employee_service.entity;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "work_shifts")
public class WorkShift {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    @Column(nullable = false)
    private Integer requiredStaff = 2;

    @Column(length = 255)
    private String description;

    public WorkShift() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    public Integer getRequiredStaff() { return requiredStaff; }
    public void setRequiredStaff(Integer requiredStaff) { this.requiredStaff = requiredStaff; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
