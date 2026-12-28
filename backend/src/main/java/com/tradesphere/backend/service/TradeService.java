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

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.tradesphere.backend.dto.TradeRequest;
import com.tradesphere.backend.model.Trade;
import com.tradesphere.backend.repository.TradeRepository;

@Service
public class TradeService {

    private final TradeRepository tradeRepository;

    private final ZoneId marketZone
            = ZoneId.of("America/New_York");

    private final BigDecimal initialBalance
            = new BigDecimal("10000.00");

    private final int initialShares = 150;

    public TradeService(TradeRepository tradeRepository) {

        this.tradeRepository = tradeRepository;
    }

    // Resolve the authenticated actor from Spring Security, not client input
    private String currentUsername() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new AccessDeniedException("Authenticated user required");
        }

        return authentication.getName();
    }

    // Record actual server time independently of simulated trade timestamps
    private Instant recordedNow() {

        return Instant.now().truncatedTo(ChronoUnit.MILLIS);
    }

    // Retrieve all trades
    @PreAuthorize("hasAnyRole('TRADER', 'SETTLEMENT_OFFICER')")
    public synchronized List<Trade> getAllTrades() {

        return tradeRepository.findAll(
                Sort.by("orderPlacedAt", "tradeId")
                        .ascending()
        );
    }

    // Calculate available cash
    private BigDecimal getAvailableBalance() {

        BigDecimal availableBalance = initialBalance;

        for (Trade trade : tradeRepository.findAll()) {

            // Process settled trades
            if (trade.status() == Trade.Status.SETTLED) {

                if (trade.tradeType() == Trade.TradeType.BUY) {

                    availableBalance
                            = availableBalance.subtract(
                                    trade.netAmount()
                            );

                } else {

                    availableBalance
                            = availableBalance.add(
                                    trade.netAmount()
                            );
                }
            }

            // Reserve funds for pending and executed BUY orders
            if (trade.tradeType() == Trade.TradeType.BUY
                    && (trade.status() == Trade.Status.PENDING
                    || trade.status() == Trade.Status.EXECUTED)) {

                availableBalance
                        = availableBalance.subtract(
                                trade.netAmount()
                        );
            }
        }

        return availableBalance;
    }

    // Calculate available shares by company
    private long getAvailableShares(String company) {

        long shares = company.equalsIgnoreCase("Fiserv")
                ? initialShares
                : 0;

        for (Trade trade : tradeRepository.findAll()) {

            if (!trade.company().equalsIgnoreCase(company)) {
                continue;
            }

            // Process settled trades
            if (trade.status() == Trade.Status.SETTLED) {

                if (trade.tradeType() == Trade.TradeType.BUY) {

                    shares += trade.quantity();

                } else {

                    shares -= trade.quantity();
                }
            }

            // Reserve shares for pending and executed SELL orders
            if (trade.tradeType() == Trade.TradeType.SELL
                    && (trade.status() == Trade.Status.PENDING
                    || trade.status() == Trade.Status.EXECUTED)) {

                shares -= trade.quantity();
            }
        }

        return shares;
    }

    // Retrieve a trade by ID
    private Trade findTradeById(String tradeId) {

        return tradeRepository.findById(tradeId)
                .orElseThrow(()
                        -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Trade not found"
                        )
                );
    }

    // Check whether a date falls on a weekend
    private boolean isWeekend(LocalDate date) {

        return date.getDayOfWeek() == DayOfWeek.SATURDAY
                || date.getDayOfWeek() == DayOfWeek.SUNDAY;
    }

    // Calculate T+1 settlement date
    private LocalDate calculateSettlementDate(
            Instant executionTime
    ) {

        LocalDate settlementDate = executionTime
                .atZone(marketZone)
                .toLocalDate()
                .plusDays(1);

        while (isWeekend(settlementDate)) {

            settlementDate = settlementDate.plusDays(1);
        }

        return settlementDate;
    }

    // Create BUY or SELL trade
    // Only TRADER can create an order
    @PreAuthorize("hasRole('TRADER')")
    public synchronized Trade createTrade(
            TradeRequest request
    ) {

        // Validate company
        if (request.company() == null
                || request.company().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company name is required"
            );
        }

        // Validate trade type
        if (request.tradeType() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trade type is required"
            );
        }

        String company = request.company().trim();

        // Validate quantity
        if (request.quantity() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be greater than zero"
            );
        }

        // Validate share price
        if (request.price() == null
                || request.price().compareTo(
                        BigDecimal.ZERO
                ) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Share price must be greater than zero"
            );
        }

        // Validate commission
        if (request.commission() == null
                || request.commission().compareTo(
                        BigDecimal.ZERO
                ) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Commission cannot be negative or null"
            );
        }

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

        // Validate BUY available balance
        if (request.tradeType() == Trade.TradeType.BUY
                && netAmount.compareTo(
                        getAvailableBalance()
                ) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient funds"
            );
        }

        // Validate SELL available shares
        if (request.tradeType() == Trade.TradeType.SELL
                && request.quantity()
                > getAvailableShares(company)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient share holdings"
            );
        }

        // Validate SELL net amount
        if (netAmount.compareTo(BigDecimal.ZERO) < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Commission exceeds trade amount"
            );
        }

        Instant orderPlacedAt = Instant.now()
                .truncatedTo(ChronoUnit.MILLIS);

        Trade trade = new Trade(
                UUID.randomUUID().toString(),
                company,
                request.tradeType(),
                request.quantity(),
                request.price(),
                request.commission(),
                tradeAmount,
                netAmount,
                orderPlacedAt,
                null, // executedAt
                null, // settlementDate

                null, // cashDebitedAt
                null, // cashCreditedAt

                null, // sharesDebitedAt
                null, // sharesCreditedAt

                null, // commissionDebitedAt
                null, // settledAt

                Trade.Status.PENDING,

                currentUsername(), // createdBy
                null, // executedBy
                null, // settledBy
                null, // executionRecordedAt
                null  // settlementRecordedAt
        );

        return tradeRepository.insert(trade);
    }

    // Execute trade
    // Only TRADER can execute an order
    @PreAuthorize("hasRole('TRADER')")
    public synchronized Trade executeTrade(
            String tradeId,
            Instant executionTime
    ) {

        Trade trade = findTradeById(tradeId);

        // Verify trade status
        if (trade.status() != Trade.Status.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only pending trades can be executed"
            );
        }

        // Verify execution timestamp
        if (executionTime == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Execution timestamp is required"
            );
        }

        executionTime = executionTime
                .truncatedTo(ChronoUnit.MILLIS);

        // Execution cannot occur before order placement
        if (executionTime.isBefore(trade.orderPlacedAt())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Execution cannot occur before order placement"
            );
        }

        LocalDate executionDate = executionTime
                .atZone(marketZone)
                .toLocalDate();

        // Weekend validation
        if (isWeekend(executionDate)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Weekend execution is not supported"
            );
        }

        LocalDate settlementDate
                = calculateSettlementDate(executionTime);

        // Create updated immutable trade record
        Trade updatedTrade = new Trade(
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
                trade.cashDebitedAt(),
                trade.cashCreditedAt(),
                trade.sharesDebitedAt(),
                trade.sharesCreditedAt(),
                trade.commissionDebitedAt(),
                trade.settledAt(),
                Trade.Status.EXECUTED,

                trade.createdBy(),
                currentUsername(), // executedBy
                trade.settledBy(),
                recordedNow(), // actual execution recording time
                trade.settlementRecordedAt()
        );

        return tradeRepository.save(updatedTrade);
    }

    // Settle trade
    // Only SETTLEMENT_OFFICER can settle an order
    @PreAuthorize("hasRole('SETTLEMENT_OFFICER')")
    public synchronized Trade settleTrade(
            String tradeId,
            Instant settlementTime
    ) {

        Trade trade = findTradeById(tradeId);

        // Verify trade status
        if (trade.status() != Trade.Status.EXECUTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only executed trades can be settled"
            );
        }

        // Validate settlement timestamp
        if (settlementTime == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Settlement timestamp is required"
            );
        }

        settlementTime = settlementTime
                .truncatedTo(ChronoUnit.MILLIS);

        // Validate previous execution data
        if (trade.executedAt() == null
                || trade.settlementDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Trade execution details are missing"
            );
        }

        // Settlement cannot occur before execution
        if (settlementTime.isBefore(trade.executedAt())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Settlement cannot occur before execution"
            );
        }

        LocalDate actualSettlementDate = settlementTime
                .atZone(marketZone)
                .toLocalDate();

        // Verify expected settlement date
        if (actualSettlementDate.isBefore(
                trade.settlementDate()
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Trade cannot be settled before its settlement date"
            );
        }

        // Weekend validation
        if (isWeekend(actualSettlementDate)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Weekend settlement is not supported"
            );
        }

        // Transaction timestamps
        Instant cashDebitedAt = null;
        Instant cashCreditedAt = null;

        Instant sharesDebitedAt = null;
        Instant sharesCreditedAt = null;

        // BUY settlement
        if (trade.tradeType() == Trade.TradeType.BUY) {

            cashDebitedAt = settlementTime;

            sharesCreditedAt = settlementTime;

        } else {

            // SELL settlement
            cashCreditedAt = settlementTime;

            sharesDebitedAt = settlementTime;
        }

        // Brokerage commission timestamp
        Instant commissionDebitedAt
                = trade.commission().compareTo(
                        BigDecimal.ZERO
                ) > 0
                ? settlementTime
                : null;

        // Create updated trade record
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
                cashDebitedAt,
                cashCreditedAt,
                sharesDebitedAt,
                sharesCreditedAt,
                commissionDebitedAt,
                settlementTime,
                Trade.Status.SETTLED,

                trade.createdBy(),
                trade.executedBy(),
                currentUsername(), // settledBy
                trade.executionRecordedAt(),
                recordedNow() // actual settlement recording time
        );

        return tradeRepository.save(settledTrade);
    }
}
