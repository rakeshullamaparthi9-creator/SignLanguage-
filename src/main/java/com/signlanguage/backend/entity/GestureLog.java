package com.signlanguage.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "gesture_logs")
public class GestureLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "predicted_sign", nullable = false)
    private String predictedSign;

    @Column(name = "confidence", nullable = false)
    private Double confidence;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    public GestureLog() {
    }

    public GestureLog(String predictedSign, Double confidence, LocalDateTime timestamp) {
        this.predictedSign = predictedSign;
        this.confidence = confidence;
        this.timestamp = timestamp;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPredictedSign() {
        return predictedSign;
    }

    public void setPredictedSign(String predictedSign) {
        this.predictedSign = predictedSign;
    }

    public Double getConfidence() {
        return confidence;
    }

    public void setConfidence(Double confidence) {
        this.confidence = confidence;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }
}
