package com.signlanguage.backend.model;

public class PredictResponse {
    private String prediction;
    private Double confidence;
    private String status;
    private String message;

    public PredictResponse() {
    }

    public PredictResponse(String prediction, Double confidence, String status, String message) {
        this.prediction = prediction;
        this.confidence = confidence;
        this.status = status;
        this.message = message;
    }

    public String getPrediction() {
        return prediction;
    }

    public void setPrediction(String prediction) {
        this.prediction = prediction;
    }

    public Double getConfidence() {
        return confidence;
    }

    public void setConfidence(Double confidence) {
        this.confidence = confidence;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
