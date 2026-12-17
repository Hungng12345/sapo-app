package com.sapo.sapofbapp.service;

import com.sapo.sapofbapp.entity.Reservation;
import com.sapo.sapofbapp.repository.ReservationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ReservationService {

    @Autowired
    private ReservationRepository reservationRepository;

    public List<Reservation> findAll() {
        return reservationRepository.findAllByOrderByReservationTimeDesc();
    }

    public Optional<Reservation> findById(Long id) {
        return reservationRepository.findById(id);
    }

    @Transactional
    public Reservation create(Reservation reservation) {
        if (reservation == null) {
            throw new IllegalArgumentException("Dữ liệu đặt bàn không hợp lệ.");
        }
        if (reservation.getCustomerName() == null || reservation.getCustomerName().isBlank()) {
            throw new IllegalArgumentException("Tên khách hàng không được để trống.");
        }
        if (reservation.getCustomerPhone() == null || reservation.getCustomerPhone().isBlank()) {
            throw new IllegalArgumentException("Số điện thoại khách hàng không được để trống.");
        }
        if (reservation.getArea() == null || reservation.getArea().isBlank()) {
            throw new IllegalArgumentException("Vui lòng chọn khu vực đặt bàn.");
        }
        if (reservation.getTableName() == null || reservation.getTableName().isBlank()) {
            throw new IllegalArgumentException("Vui lòng chọn bàn.");
        }

        reservation.setCustomerName(reservation.getCustomerName().trim());
        reservation.setCustomerPhone(reservation.getCustomerPhone().trim());
        reservation.setArea(reservation.getArea().trim());
        reservation.setTableName(reservation.getTableName().trim());

        if (reservation.getGuestCount() == null || reservation.getGuestCount() < 1) {
            reservation.setGuestCount(2);
        }
        if (reservation.getDepositAmount() == null || reservation.getDepositAmount() < 0) {
            reservation.setDepositAmount(0.0);
        }
        if (reservation.getReservationTime() == null) {
            reservation.setReservationTime(OffsetDateTime.now().plusHours(1));
        }
        if (reservation.getStatus() == null || reservation.getStatus().isBlank()) {
            reservation.setStatus("CONFIRMED");
        } else {
            reservation.setStatus(reservation.getStatus().trim().toUpperCase());
        }
        if (reservation.getNote() != null) {
            reservation.setNote(reservation.getNote().trim());
        }

        return reservationRepository.save(reservation);
    }

    @Transactional
    public Reservation update(Long id, Reservation updated) {
        if (updated == null) {
            throw new IllegalArgumentException("Dữ liệu cập nhật đặt bàn không hợp lệ.");
        }
        return reservationRepository.findById(id).map(r -> {
            if (updated.getCustomerName() != null && !updated.getCustomerName().isBlank()) {
                r.setCustomerName(updated.getCustomerName().trim());
            }
            if (updated.getCustomerPhone() != null && !updated.getCustomerPhone().isBlank()) {
                r.setCustomerPhone(updated.getCustomerPhone().trim());
            }
            if (updated.getArea() != null && !updated.getArea().isBlank()) {
                r.setArea(updated.getArea().trim());
            }
            if (updated.getTableName() != null && !updated.getTableName().isBlank()) {
                r.setTableName(updated.getTableName().trim());
            }
            if (updated.getGuestCount() != null) {
                r.setGuestCount(Math.max(1, updated.getGuestCount()));
            }
            if (updated.getReservationTime() != null) {
                r.setReservationTime(updated.getReservationTime());
            }
            if (updated.getDepositAmount() != null) {
                r.setDepositAmount(Math.max(0.0, updated.getDepositAmount()));
            }
            if (updated.getNote() != null) {
                r.setNote(updated.getNote().trim());
            }
            if (updated.getStatus() != null && !updated.getStatus().isBlank()) {
                r.setStatus(updated.getStatus().trim().toUpperCase());
            }
            return reservationRepository.save(r);
        }).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiếu đặt bàn với ID: " + id));
    }

    @Transactional
    public Reservation updateStatus(Long id, String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Trạng thái không được để trống.");
        }
        return reservationRepository.findById(id).map(r -> {
            r.setStatus(status.trim().toUpperCase());
            return reservationRepository.save(r);
        }).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiếu đặt bàn với ID: " + id));
    }

    @Transactional
    public void delete(Long id) {
        if (id != null && reservationRepository.existsById(id)) {
            reservationRepository.deleteById(id);
        }
    }

    @Transactional
    public void clearAll() {
        reservationRepository.deleteAll();
    }
}
