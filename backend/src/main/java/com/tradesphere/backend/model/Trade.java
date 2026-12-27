package com.tradesphere.backend.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record Trade(
        String tradeId,
        String company,
        TradeType tradeType,
        int quantity,
        BigDecimal price,
        BigDecimal commission,
        BigDecimal tradeAmount,
        BigDecimal netAmount,
        Instant orderPlacedAt,
        Instant executedAt,
        LocalDate settlementDate,
        Instant cashDebitedAt,
        Instant cashCreditedAt,
        Instant sharesDebitedAt,
        Instant sharesCreditedAt,
        Instant commissionDebitedAt,
        Instant settledAt,
        Status status
        ) {

    public enum TradeType {
        BUY,
        SELL
    }

    public enum Status {
        PENDING,
        EXECUTED,
        SETTLED,
        FAILED
    }
}
