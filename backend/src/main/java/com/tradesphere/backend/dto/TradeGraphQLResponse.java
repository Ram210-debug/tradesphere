package com.tradesphere.backend.dto;

import com.tradesphere.backend.model.Trade;

public record TradeGraphQLResponse(
        String tradeId,
        String company,
        String tradeType,
        int quantity,
        String price,
        String commission,
        String tradeAmount,
        String netAmount,
        String orderPlacedAt,
        String executedAt,
        String settlementDate,
        String cashDebitedAt,
        String cashCreditedAt,
        String sharesDebitedAt,
        String sharesCreditedAt,
        String commissionDebitedAt,
        String settledAt,
        String status,

        // Audit information
        String createdBy,
        String executedBy,
        String settledBy,
        String executionRecordedAt,
        String settlementRecordedAt
) {

    public static TradeGraphQLResponse fromTrade(Trade trade) {

        return new TradeGraphQLResponse(
                trade.tradeId(),
                trade.company(),
                trade.tradeType().name(),
                trade.quantity(),
                trade.price().toPlainString(),
                trade.commission().toPlainString(),
                trade.tradeAmount().toPlainString(),
                trade.netAmount().toPlainString(),
                format(trade.orderPlacedAt()),
                format(trade.executedAt()),
                format(trade.settlementDate()),
                format(trade.cashDebitedAt()),
                format(trade.cashCreditedAt()),
                format(trade.sharesDebitedAt()),
                format(trade.sharesCreditedAt()),
                format(trade.commissionDebitedAt()),
                format(trade.settledAt()),
                trade.status().name(),

                trade.createdBy(),
                trade.executedBy(),
                trade.settledBy(),
                format(trade.executionRecordedAt()),
                format(trade.settlementRecordedAt())
        );
    }

    private static String format(Object value) {

        return value == null
                ? null
                : value.toString();
    }
}
