package com.signlanguage.backend.service;

import com.signlanguage.backend.entity.GestureLog;
import com.signlanguage.backend.model.PredictRequest;
import com.signlanguage.backend.model.PredictResponse;
import com.signlanguage.backend.repository.GestureLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PredictionService {

    private final GestureLogRepository logRepository;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${ai-service.url}")
    private String aiServiceUrl;

    public PredictionService(GestureLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    public PredictResponse getPrediction(PredictRequest request) {
        try {
            String url = aiServiceUrl + "/predict";
            PredictResponse response = restTemplate.postForObject(url, request, PredictResponse.class);
            if (response != null && "success".equals(response.getStatus()) && !"None".equals(response.getPrediction())) {
                // Save to database only if it's a valid prediction (not None)
                GestureLog log = new GestureLog(
                    response.getPrediction(),
                    response.getConfidence(),
                    LocalDateTime.now()
                );
                logRepository.save(log);
            }
            return response;
        } catch (Exception e) {
            return new PredictResponse("Offline", 0.0, "error", "AI Service Connection Error: " + e.getMessage());
        }
    }

    public List<GestureLog> getHistory() {
        return logRepository.findAllByOrderByTimestampDesc();
    }

    public void clearHistory() {
        logRepository.deleteAll();
    }

    public String triggerTrain() {
        try {
            String url = aiServiceUrl + "/train";
            return restTemplate.postForObject(url, null, String.class);
        } catch (Exception e) {
            return "{\"status\":\"error\",\"message\":\"AI Service offline: " + e.getMessage() + "\"}";
        }
    }

    public String getAiStatus() {
        try {
            String url = aiServiceUrl + "/status";
            return restTemplate.getForObject(url, String.class);
        } catch (Exception e) {
            return "{\"status\":\"offline\",\"message\":\"AI Service offline: " + e.getMessage() + "\"}";
        }
    }
}
