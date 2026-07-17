package com.signlanguage.backend.model;

public class PredictRequest {
    private String image;

    public PredictRequest() {
    }

    public PredictRequest(String image) {
        this.image = image;
    }

    public String getImage() {
        return image;
    }

    public void setImage(String image) {
        this.image = image;
    }
}
