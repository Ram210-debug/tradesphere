package com.tradesphere.backend.service;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.tradesphere.backend.dto.TradeRequest;
import com.tradesphere.backend.model.Trade;

@Service
public class TradeService {

    // Temporary in-memory storage
    private final List<Trade> trades = new ArrayList<>();

    // Market timezone
    private final ZoneId marketZone
            = ZoneId.of("America/New_York");

    // Initial customer account information
    private final BigDecimal initialBalance
            = new BigDecimal("10000.00");

    private final int initialShares = 150;

    // METHOD 1: RETRIEVE ALL TRADES
    public synchronized List<Trade> getAllTrades() {

        return List.copyOf(trades);
    }

    // METHOD 2: CALCULATE AVAILABLE CASH
    private BigDecimal getAvailableBalance() {

        BigDecimal availableBalance = initialBalance;

        for (Trade trade : trades) {

            // Process settled transactions
            if (trade.status() == Trade.Status.SETTLED) {

                if (trade.tradeType() == Trade.TradeType.BUY) {

                    availableBalance = availableBalance
                            .subtract(trade.netAmount());

                } else {

                    availableBalance = availableBalance
                            .add(trade.netAmount());
                }
            }

            // Reserve cash for unsettled BUY trades
            if (trade.tradeType() == Trade.TradeType.BUY
                    && (trade.status() == Trade.Status.PENDING
                    || trade.status() == Trade.Status.EXECUTED)) {

                availableBalance = availableBalance
                        .subtract(trade.netAmount());
            }
        }

        return availableBalance;
    }

    // METHOD 3: CALCULATE AVAILABLE SHARES
    private int getAvailableShares(String company) {

        int shares = company.equalsIgnoreCase("Fiserv")
                ? initialShares
                : 0;

        for (Trade trade : trades) {

            // Ignore unrelated companies
            if (!trade.company().equalsIgnoreCase(company)) {

                continue;
            }

            // Calculate settled shares
            if (trade.status() == Trade.Status.SETTLED) {

                if (trade.tradeType() == Trade.TradeType.BUY) {

                    shares += trade.quantity();

                } else {

                    shares -= trade.quantity();
                }
            }

            // Reserve shares for unsettled SELL trades
            if (trade.tradeType() == Trade.TradeType.SELL
                    && (trade.status() == Trade.Status.PENDING
                    || trade.status() == Trade.Status.EXECUTED)) {

                shares -= trade.quantity();
            }
        }

        return shares;
    }

    // METHOD 4: FIND TRADE BY ID
    private int findTradeIndex(String tradeId) {

        for (int i = 0; i < trades.size(); i++) {

            if (trades.get(i).tradeId().equals(tradeId)) {

                return i;
            }
        }

        throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Trade not found"
        );
    }

    // METHOD 5: CREATE TRADE ORDER
    public synchronized Trade createTrade(
            TradeRequest request
    ) {

        String company = request.company().trim();

        // Calculate gross trade amount
        BigDecimal tradeAmount = request.price()
                .multiply(
                        BigDecimal.valueOf(request.quantity())
                );

        // Calculate net amount
        BigDecimal netAmount
                = request.tradeType() == Trade.TradeType.BUY
                ? tradeAmount.add(request.commission())
                : tradeAmount.subtract(request.commission());

        // Validate BUY order
        if (request.tradeType() == Trade.TradeType.BUY
                && netAmount.compareTo(getAvailableBalance()) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient funds"
            );
        }

        // Validate SELL order
        if (request.tradeType() == Trade.TradeType.SELL
                && request.quantity() > getAvailableShares(company)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient share holdings"
            );
        }

        // Validate commission
        if (netAmount.compareTo(BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Commission exceeds trade amount"
            );
        }

        // Create new trade
        Trade trade = new Trade(
                UUID.randomUUID().toString(),
                company,
                request.tradeType(),
                request.quantity(),
                request.price(),
                request.commission(),
                tradeAmount,
                netAmount,
                // Order timestamp
                Instant.now(),
                // Execution and settlement date
                null,
                null,
                // Cash debit and credit
                null,
                null,
                // Shares debit and credit
                null,
                null,
                // Commission and settlement timestamps
                null,
                null,
                Trade.Status.PENDING
        );

        // Store trade
        trades.add(trade);

        return trade;
    }

    // METHOD 6: CALCULATE T+1 SETTLEMENT DATE
    private LocalDate calculateSettlementDate(
            Instant executionTime
    ) {

        LocalDate settlementDate = executionTime
                .atZone(marketZone)
                .toLocalDate()
                .plusDays(1);

        // Skip Saturdays and Sundays
        while (settlementDate.getDayOfWeek() == DayOfWeek.SATURDAY
                || settlementDate.getDayOfWeek() == DayOfWeek.SUNDAY) {

            settlementDate = settlementDate.plusDays(1);
        }

        return settlementDate;
    }

    // METHOD 7: EXECUTE TRADE
    public synchronized Trade executeTrade(
            String tradeId,
            Instant executionTime
    ) {

        // Find existing trade
        int index = findTradeIndex(tradeId);

        Trade trade = trades.get(index);

        // Validate trade status
        if (trade.status() != Trade.Status.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trade is not eligible for execution"
            );
        }

        // Validate execution timestamp
        if (executionTime.isBefore(trade.orderPlacedAt())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Execution cannot occur before order placement"
            );
        }

        // Retrieve execution day in Eastern Time
        DayOfWeek executionDay = executionTime
                .atZone(marketZone)
                .getDayOfWeek();

        // Prevent weekend execution
        if (executionDay == DayOfWeek.SATURDAY
                || executionDay == DayOfWeek.SUNDAY) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Weekend execution is not supported"
            );
        }

        // Calculate T+1 settlement date
        LocalDate settlementDate
                = calculateSettlementDate(executionTime);

        // Create updated trade object
        Trade executedTrade = new Trade(
                trade.tradeId(),
                trade.company(),
                trade.tradeType(),
                trade.quantity(),
                trade.price(),
                trade.commission(),
                trade.tradeAmount(),
                trade.netAmount(),
                trade.orderPlacedAt(),
                executionTime,
                settlementDate,
                // Cash debit and credit
                null,
                null,
                // Shares debit and credit
                null,
                null,
                // Commission and settlement timestamps
                null,
                null,
                Trade.Status.EXECUTED
        );

        // Replace existing trade
        trades.set(index, executedTrade);

        return executedTrade;
    }

    // METHOD 8: SETTLE TRADE
    public synchronized Trade settleTrade(
            String tradeId,
            Instant settlementTime
    ) {

        // Find existing trade
        int index = findTradeIndex(tradeId);

        Trade trade = trades.get(index);

        // Validate trade status
        if (trade.status() != Trade.Status.EXECUTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trade is not eligible for settlement"
            );
        }

        // Validate settlement details
        if (trade.executedAt() == null
                || trade.settlementDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Missing settlement details"
            );
        }

        // Convert timestamp to market date
        LocalDate actualSettlementDate = settlementTime
                .atZone(marketZone)
                .toLocalDate();

        // Prevent early settlement
        if (actualSettlementDate.isBefore(
                trade.settlementDate()
        )
                || settlementTime.isBefore(trade.executedAt())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Settlement date has not been reached"
            );
        }

        // Prevent weekend settlement
        if (actualSettlementDate.getDayOfWeek()
                == DayOfWeek.SATURDAY
                || actualSettlementDate.getDayOfWeek()
                == DayOfWeek.SUNDAY) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Weekend settlement is not supported"
            );
        }

        // Determine transaction type
        boolean isBuy
                = trade.tradeType() == Trade.TradeType.BUY;

        // Create settled trade object
        Trade settledTrade = new Trade(
                trade.tradeId(),
                trade.company(),
                trade.tradeType(),
                trade.quantity(),
                trade.price(),
                trade.commission(),
                trade.tradeAmount(),
                trade.netAmount(),
                trade.orderPlacedAt(),
                trade.executedAt(),
                trade.settlementDate(),
                // Cash debited at
                isBuy ? settlementTime : null,
                // Cash credited at
                isBuy ? null : settlementTime,
                // Shares debited at
                isBuy ? null : settlementTime,
                // Shares credited at
                isBuy ? settlementTime : null,
                // Brokerage commission debited at
                trade.commission().signum() > 0
                ? settlementTime
                : null,
                // Settlement completed at
                settlementTime,
                Trade.Status.SETTLED
        );

        // Replace existing trade
        trades.set(index, settledTrade);

        return settledTrade;
    }
}
