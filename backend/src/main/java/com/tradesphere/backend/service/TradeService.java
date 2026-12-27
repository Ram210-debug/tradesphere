package com.tradesphere.backend.service;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.tradesphere.backend.dto.TradeRequest;
import com.tradesphere.backend.model.Trade;
import com.tradesphere.backend.repository.TradeRepository;

@Service
public class TradeService {

    // MongoDB repository
    private final TradeRepository tradeRepository;

    // Market timezone
    private final ZoneId marketZone
            = ZoneId.of("America/New_York");

    // Initial customer account
    private final BigDecimal initialBalance
            = new BigDecimal("10000.00");

    private final int initialShares = 150;

    // Constructor dependency injection
    public TradeService(TradeRepository tradeRepository) {

        this.tradeRepository = tradeRepository;
    }

    // METHOD 1: RETRIEVE ALL TRADES FROM MONGODB
    public synchronized List<Trade> getAllTrades() {

        return tradeRepository.findAll(
                Sort.by("orderPlacedAt", "tradeId").ascending()
        );
    }

    // METHOD 2: CALCULATE AVAILABLE CASH
    private BigDecimal getAvailableBalance() {

        BigDecimal availableBalance = initialBalance;

        List<Trade> trades = tradeRepository.findAll();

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

            // Reserve funds for unsettled BUY orders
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
    private long getAvailableShares(String company) {

        long shares = company.equalsIgnoreCase("Fiserv")
                ? initialShares
                : 0;

        List<Trade> trades = tradeRepository.findAll();

        for (Trade trade : trades) {

            if (!trade.company().equalsIgnoreCase(company)) {

                continue;
            }

            // Calculate settled holdings
            if (trade.status() == Trade.Status.SETTLED) {

                if (trade.tradeType() == Trade.TradeType.BUY) {

                    shares += trade.quantity();

                } else {

                    shares -= trade.quantity();
                }
            }

            // Reserve securities for unsettled SELL orders
            if (trade.tradeType() == Trade.TradeType.SELL
                    && (trade.status() == Trade.Status.PENDING
                    || trade.status() == Trade.Status.EXECUTED)) {

                shares -= trade.quantity();
            }
        }

        return shares;
    }

    // METHOD 4: FIND TRADE BY ID
    private Trade findTradeById(String tradeId) {

        return tradeRepository.findById(tradeId)
                .orElseThrow(()
                        -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Trade not found"
                        )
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

        // Validate brokerage commission
        if (netAmount.compareTo(BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Commission exceeds trade amount"
            );
        }

        // Create trade object
        Trade trade = new Trade(
                UUID.randomUUID().toString(),
                company,
                request.tradeType(),
                request.quantity(),
                request.price(),
                request.commission(),
                tradeAmount,
                netAmount,
                // Order placed timestamp
                Instant.now().truncatedTo(ChronoUnit.MILLIS),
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

        // Insert trade into MongoDB
        return tradeRepository.insert(trade);
    }

    // METHOD 6: CALCULATE T+1 SETTLEMENT DATE
    private LocalDate calculateSettlementDate(
            Instant executionTime
    ) {

        LocalDate settlementDate = executionTime
                .atZone(marketZone)
                .toLocalDate()
                .plusDays(1);

        // Skip weekends
        while (settlementDate.getDayOfWeek()
                == DayOfWeek.SATURDAY
                || settlementDate.getDayOfWeek()
                == DayOfWeek.SUNDAY) {

            settlementDate = settlementDate.plusDays(1);
        }

        return settlementDate;
    }

    // METHOD 7: EXECUTE TRADE
    public synchronized Trade executeTrade(
            String tradeId,
            Instant executionTime
    ) {

        // Retrieve existing trade from MongoDB
        Trade trade = findTradeById(tradeId);

        // Validate current status
        if (trade.status() != Trade.Status.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trade is not eligible for execution"
            );
        }

        // Validate execution time
        if (executionTime.isBefore(trade.orderPlacedAt())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Execution cannot occur before order placement"
            );
        }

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

        LocalDate settlementDate
                = calculateSettlementDate(executionTime);

        // Create updated trade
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
                executionTime.truncatedTo(ChronoUnit.MILLIS),
                settlementDate,
                null,
                null,
                null,
                null,
                null,
                null,
                Trade.Status.EXECUTED
        );

        // Update MongoDB document
        return tradeRepository.save(executedTrade);
    }

    // METHOD 8: SETTLE TRADE
    public synchronized Trade settleTrade(
            String tradeId,
            Instant settlementTime
    ) {

        // Retrieve trade from MongoDB
        Trade trade = findTradeById(tradeId);

        // Validate status
        if (trade.status() != Trade.Status.EXECUTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trade is not eligible for settlement"
            );
        }

        // Validate settlement information
        if (trade.executedAt() == null
                || trade.settlementDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Missing settlement details"
            );
        }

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

        // Determine BUY or SELL
        boolean isBuy
                = trade.tradeType() == Trade.TradeType.BUY;

        // Match MongoDB timestamp precision
        Instant settledTime
                = settlementTime.truncatedTo(ChronoUnit.MILLIS);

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
                isBuy ? settledTime : null,
                // Cash credited at
                isBuy ? null : settledTime,
                // Shares debited at
                isBuy ? null : settledTime,
                // Shares credited at
                isBuy ? settledTime : null,
                // Commission debited at
                trade.commission().signum() > 0
                ? settledTime
                : null,
                // Settlement completed at
                settledTime,
                Trade.Status.SETTLED
        );

        // Save final settlement in MongoDB
        return tradeRepository.save(settledTrade);
    }
}
