package com.tradesphere.backend.dto;

import java.time.Instant;

import jakarta.validation.constraints.NotNull;

public record TradeTimeRequest(
        @NotNull
        Instant timestamp
        ) {}
