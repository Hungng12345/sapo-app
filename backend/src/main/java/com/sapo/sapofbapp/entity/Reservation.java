package com.sapo.sapofbapp.entity;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_name", nullable = false)
    private String customerName;

    @Column(name = "customer_phone", nullable = false)
    private String customerPhone;

    @Column(name = "area", nullable = false)
    private String area;

    @Column(name = "table_name", nullable = false)
    private String tableName;

    @Column(name = "guest_count", nullable = false)
    private Integer guestCount = 2;

    @Column(name = "reservation_time", nullable = false)
    @JsonFormat(shape = JsonFormat.Shape.STRING)
    private OffsetDateTime reservationTime;

    @Column(name = "deposit_amount")
    private Double depositAmount = 0.0;

    @Column(name = "note")
    private String note;

    @Column(name = "status", nullable = false)
    private String status = "CONFIRMED"; // CONFIRMED, CHECKED_IN, CANCELLED

    @Column(name = "created_at")
    @JsonFormat(shape = JsonFormat.Shape.STRING)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = OffsetDateTime.now();
        }
        if (this.status == null || this.status.isBlank()) {
            this.status = "CONFIRMED";
        }
        if (this.depositAmount == null) {
            this.depositAmount = 0.0;
        }
        if (this.guestCount == null) {
            this.guestCount = 2;
        }
    }

    public Reservation() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }

    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }

    public String getTableName() { return tableName; }
    public void setTableName(String tableName) { this.tableName = tableName; }

    public Integer getGuestCount() { return guestCount; }
    public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }

    public OffsetDateTime getReservationTime() { return reservationTime; }
    public void setReservationTime(OffsetDateTime reservationTime) { this.reservationTime = reservationTime; }

    public Double getDepositAmount() { return depositAmount; }
    public void setDepositAmount(Double depositAmount) { this.depositAmount = depositAmount; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
