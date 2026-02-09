package com.manut.backend.service;

import com.manut.backend.exception.ResourceNotFoundException;
import com.manut.backend.model.Shift;
import com.manut.backend.model.ShiftStatus;
import com.manut.backend.model.Store;
import com.manut.backend.model.User;
import com.manut.backend.repository.ShiftRepository;
import com.manut.backend.repository.StoreRepository;
import com.manut.backend.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ShiftService {

    private final ShiftRepository shiftRepository;
    private final StoreRepository storeRepository;
    private final TransactionRepository transactionRepository; // For calculating expected cash

    public Optional<Shift> getCurrentShift(Integer cashierId) {
        return shiftRepository.findByCashierIdAndEndTimeIsNull(cashierId);
    }

    @Transactional
    public Shift startShift(Integer storeId, User cashier, BigDecimal initialCash, String notes) {
        Optional<Shift> existingShift = getCurrentShift(cashier.getId());
        if (existingShift.isPresent()) {
            System.out.println("DEBUG: Found existing shift ID: " + existingShift.get().getId() + " for cashier "
                    + cashier.getId());
            throw new RuntimeException("User already has an active shift (ID: " + existingShift.get().getId() + ").");
        }

        Store store = storeRepository.getReferenceById(storeId);

        Shift shift = new Shift();
        shift.setStore(store);
        shift.setCashier(cashier);
        shift.setStartTime(LocalDateTime.now());
        shift.setInitialCash(initialCash);
        shift.setNotes(notes);
        shift.setStatus(ShiftStatus.OPEN);

        return shiftRepository.save(shift);
    }

    @Transactional
    public Shift endShift(Integer cashierId, BigDecimal finalCash, String notes) {
        Shift shift = getCurrentShift(cashierId)
                .orElseThrow(() -> new ResourceNotFoundException("No active shift found for user."));

        shift.setEndTime(LocalDateTime.now());
        shift.setFinalCash(finalCash);
        shift.setStatus(ShiftStatus.CLOSED);
        if (notes != null) {
            shift.setNotes(shift.getNotes() != null ? shift.getNotes() + "\n" + notes : notes);
        }

        // Calculate Expected Cash: Initial + Sum of Cash Transactions
        // Implementation note: Ideally we query transactions linked to this shift.
        // For now, simpler implementation or TODO.
        // BigDecimal totalSales =
        // transactionRepository.sumCashByShiftId(shift.getId());
        // shift.setExpectedCash(shift.getInitialCash().add(totalSales));

        shift.setDifference(finalCash.subtract(shift.getInitialCash())); // Simplified logic

        return shiftRepository.save(shift);
    }

    public java.util.List<Shift> getAllShifts(Integer storeId, String status) {
        if (status != null && !status.equals("ALL")) {
            try {
                return shiftRepository.findByStoreIdAndStatusOrderByStartTimeDesc(storeId, ShiftStatus.valueOf(status));
            } catch (IllegalArgumentException e) {
                // Invalid status, return all or empty? Return all for now.
            }
        }
        return shiftRepository.findByStoreIdOrderByStartTimeDesc(storeId);
    }
}
