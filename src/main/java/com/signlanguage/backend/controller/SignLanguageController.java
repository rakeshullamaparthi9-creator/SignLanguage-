package com.signlanguage.backend.controller;

import com.signlanguage.backend.entity.GestureLog;
import com.signlanguage.backend.model.PredictRequest;
import com.signlanguage.backend.model.PredictResponse;
import com.signlanguage.backend.service.PredictionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class SignLanguageController {

    private final PredictionService predictionService;

    public SignLanguageController(PredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @PostMapping("/predict")
    public ResponseEntity<PredictResponse> predict(@RequestBody PredictRequest request) {
        PredictResponse response = predictionService.getPrediction(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    public ResponseEntity<List<GestureLog>> getHistory() {
        List<GestureLog> history = predictionService.getHistory();
        return ResponseEntity.ok(history);
    }

    @DeleteMapping("/history")
    public ResponseEntity<Map<String, String>> clearHistory() {
        predictionService.clearHistory();
        Map<String, String> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "History cleared successfully");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/train")
    public ResponseEntity<String> triggerTraining() {
        String response = predictionService.triggerTrain();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getSystemStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("javaStatus", "online");

        boolean dbOk = true;
        try {
            predictionService.getHistory();
        } catch (Exception e) {
            dbOk = false;
        }
        status.put("databaseConnected", dbOk);

        // Fetch python status
        String pythonStatusRaw = predictionService.getAiStatus();
        status.put("pythonStatus", pythonStatusRaw);

        return ResponseEntity.ok(status);
    }
}
