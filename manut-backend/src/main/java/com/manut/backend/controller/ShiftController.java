package com.manut.backend.controller;

import com.manut.backend.model.Shift;
import com.manut.backend.payload.request.ShiftEndRequest;
import com.manut.backend.payload.request.ShiftStartRequest;
import com.manut.backend.repository.UserRepository;
import com.manut.backend.security.services.UserDetailsImpl;
import com.manut.backend.service.ShiftService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;
    private final UserRepository userRepository;

    @GetMapping("/current")
    public ResponseEntity<Shift> getCurrentShift() {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return shiftService.getCurrentShift(userDetails.getId())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    @GetMapping("/status")
    public ResponseEntity<?> getShiftStatus() {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                    .getPrincipal();

            java.util.Optional<Shift> currentShift = shiftService.getCurrentShift(userDetails.getId());

            if (currentShift.isPresent()
                    && com.manut.backend.model.ShiftStatus.OPEN.equals(currentShift.get().getStatus())) {
                java.util.Map<String, Object> shiftInfo = new java.util.HashMap<>();
                shiftInfo.put("id", currentShift.get().getId());
                shiftInfo.put("openedAt", currentShift.get().getStartTime());
                shiftInfo.put("initialCash", currentShift.get().getInitialCash());

                java.util.Map<String, Object> data = new java.util.HashMap<>();
                data.put("status", "OPEN");
                data.put("currentShift", shiftInfo);

                java.util.Map<String, Object> response = new java.util.HashMap<>();
                response.put("success", true);
                response.put("data", data);

                return ResponseEntity.ok(response);
            } else {
                java.util.Map<String, Object> data = new java.util.HashMap<>();
                data.put("status", "CLOSED");
                data.put("currentShift", null);

                java.util.Map<String, Object> response = new java.util.HashMap<>();
                response.put("success", true);
                response.put("data", data);

                return ResponseEntity.ok(response);
            }
        } catch (Exception e) {
            e.printStackTrace();
            java.util.Map<String, Object> errorResponse = new java.util.HashMap<>();
            errorResponse.put("success", false);
            errorResponse.put("error", e.getMessage() != null ? e.getMessage() : "Internal server error");
            return ResponseEntity.status(500).body(errorResponse);
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllShifts(@RequestParam(required = false) String status) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        return ResponseEntity.ok(shiftService.getAllShifts(userDetails.getStoreId(), status));
    }

    @PostMapping("/start")
    public ResponseEntity<?> startShift(@RequestBody ShiftStartRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();
        // Since we need User Entity passed to service, we fetch it or trust ID. Service
        // takes Entity.
        // Ideally Service takes ID to avoid re-fetching here, but Service fetches
        // anyway?
        // Let's modify Service to take ID? No, Service uses Entity.
        // We fetch here.

        com.manut.backend.model.User cashier = userRepository.getReferenceById(userDetails.getId());

        try {
            Shift shift = shiftService.startShift(userDetails.getStoreId(), cashier, request.getInitialCash(),
                    request.getNotes());
            return ResponseEntity.ok(shift);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/open")
    public ResponseEntity<?> openShift(@RequestBody ShiftStartRequest request) {
        // Alias for /start to support legacy frontend code
        return startShift(request);
    }

    @PostMapping("/end")
    public ResponseEntity<?> endShift(@RequestBody ShiftEndRequest request) {
        UserDetailsImpl userDetails = (UserDetailsImpl) SecurityContextHolder.getContext().getAuthentication()
                .getPrincipal();

        try {
            Shift shift = shiftService.endShift(userDetails.getId(), request.getFinalCash(), request.getNotes());
            return ResponseEntity.ok(shift);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
