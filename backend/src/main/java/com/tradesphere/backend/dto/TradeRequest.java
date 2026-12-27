package com.tradesphere.backend.dto;

import java.math.BigDecimal;

import com.tradesphere.backend.model.Trade.TradeType;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record TradeRequest(
        @NotBlank
        @Size(max = 100)
        String company,
        @NotNull
        TradeType tradeType,
        @NotNull
        @Positive
        Integer quantity,
        @NotNull
        @Positive
        @Digits(integer = 10, fraction = 2)
        BigDecimal price,
        @NotNull
        @PositiveOrZero
        @Digits(integer = 10, fraction = 2)
        BigDecimal commission
        ) {}
