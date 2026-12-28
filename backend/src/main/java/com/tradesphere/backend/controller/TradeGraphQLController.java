package com.tradesphere.backend.controller;

import java.util.List;
import java.time.Instant;
import java.time.format.DateTimeParseException;

import jakarta.validation.Valid;
import jakarta.validation.ConstraintViolationException;

import graphql.GraphQLError;
import graphql.GraphqlErrorBuilder;

import org.springframework.stereotype.Controller;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.validation.BindException;

import org.springframework.security.access.AccessDeniedException;

import org.springframework.graphql.execution.ErrorType;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.GraphQlExceptionHandler;

import com.tradesphere.backend.dto.TradeRequest;
import com.tradesphere.backend.dto.TradeGraphQLResponse;
import com.tradesphere.backend.model.Trade;
import com.tradesphere.backend.service.TradeService;

@Controller
public class TradeGraphQLController {

    private final TradeService tradeService;

    public TradeGraphQLController(TradeService tradeService) {

        this.tradeService = tradeService;
    }

    // Retrieve all trades
    @QueryMapping
    public List<TradeGraphQLResponse> trades() {

        return tradeService.getAllTrades()
                .stream()
                .map(TradeGraphQLResponse::fromTrade)
                .toList();
    }

    // Retrieve a specific trade
    @QueryMapping
    public TradeGraphQLResponse tradeById(
            @Argument("tradeId") String tradeId
    ) {

        return tradeService.getAllTrades()
                .stream()
                .filter(trade
                        -> trade.tradeId().equals(tradeId)
                )
                .map(TradeGraphQLResponse::fromTrade)
                .findFirst()
                .orElse(null);
    }

    // Retrieve trades by status
    @QueryMapping
    public List<TradeGraphQLResponse> tradesByStatus(
            @Argument("status") Trade.Status status
    ) {

        return tradeService.getAllTrades()
                .stream()
                .filter(trade
                        -> trade.status() == status
                )
                .map(TradeGraphQLResponse::fromTrade)
                .toList();
    }

    // Create BUY or SELL order
    @MutationMapping
    public TradeGraphQLResponse createTrade(
            @Argument("input") @Valid TradeRequest request
    ) {

        Trade trade = tradeService.createTrade(request);

        return TradeGraphQLResponse.fromTrade(trade);
    }

    // Execute trade
    @MutationMapping
    public TradeGraphQLResponse executeTrade(
            @Argument("tradeId") String tradeId,
            @Argument("timestamp") String timestamp
    ) {

        Trade trade = tradeService.executeTrade(
                tradeId,
                parseTimestamp(timestamp)
        );

        return TradeGraphQLResponse.fromTrade(trade);
    }

    // Settle trade
    @MutationMapping
    public TradeGraphQLResponse settleTrade(
            @Argument("tradeId") String tradeId,
            @Argument("timestamp") String timestamp
    ) {

        Trade trade = tradeService.settleTrade(
                tradeId,
                parseTimestamp(timestamp)
        );

        return TradeGraphQLResponse.fromTrade(trade);
    }

    // Convert incoming timestamp into Instant
    private Instant parseTimestamp(String timestamp) {

        try {

            return Instant.parse(timestamp);

        } catch (DateTimeParseException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid timestamp format"
            );
        }
    }

    // Handle business exceptions
    @GraphQlExceptionHandler
    public GraphQLError handleBusinessError(
            GraphqlErrorBuilder<?> builder,
            ResponseStatusException exception
    ) {

        // Do not expose internal server errors
        if (exception.getStatusCode().is5xxServerError()) {

            return builder
                    .errorType(ErrorType.INTERNAL_ERROR)
                    .message("An internal error occurred")
                    .build();
        }

        ErrorType errorType
                = exception.getStatusCode().value() == 404
                ? ErrorType.NOT_FOUND
                : ErrorType.BAD_REQUEST;

        return builder
                .errorType(errorType)
                .message(
                        exception.getReason() == null
                        ? "Trade operation failed"
                        : exception.getReason()
                )
                .build();
    }

    // Handle validation errors
    @GraphQlExceptionHandler
    public GraphQLError handleValidationError(
            GraphqlErrorBuilder<?> builder,
            ConstraintViolationException exception
    ) {

        return builder
                .errorType(ErrorType.BAD_REQUEST)
                .message("Invalid trade input")
                .build();
    }

    // Handle GraphQL input binding errors
    @GraphQlExceptionHandler
    public GraphQLError handleBindingError(
            GraphqlErrorBuilder<?> builder,
            BindException exception
    ) {

        return builder
                .errorType(ErrorType.BAD_REQUEST)
                .message("Invalid trade input format")
                .build();
    }

    // Handle role-based authorization errors
    @GraphQlExceptionHandler
    public GraphQLError handleAccessDenied(
            GraphqlErrorBuilder<?> builder,
            AccessDeniedException exception
    ) {

        return builder
                .errorType(ErrorType.FORBIDDEN)
                .message(
                        "You are not authorized to perform this operation."
                )
                .build();
    }
}
