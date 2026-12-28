package com.tradesphere.backend.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "trades")
public record Trade(
        @Id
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
        Status status,
        // Audit information
        String createdBy,
        String executedBy,
        String settledBy,
        // Actual system recording timestamps
        Instant executionRecordedAt,
        Instant settlementRecordedAt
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
