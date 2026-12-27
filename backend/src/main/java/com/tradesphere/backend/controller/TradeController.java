package com.tradesphere.backend.controller;

import com.tradesphere.backend.dto.TradeRequest;
import com.tradesphere.backend.dto.TradeTimeRequest;
import com.tradesphere.backend.model.Trade;
import com.tradesphere.backend.service.TradeService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trades")
public class TradeController {

    private final TradeService tradeService;

    public TradeController(TradeService tradeService) {

        this.tradeService = tradeService;
    }

    // Retrieve trades
    @GetMapping
    public List<Trade> getAllTrades() {

        return tradeService.getAllTrades();
    }

    // Submit order
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Trade createTrade(
            @Valid @RequestBody TradeRequest request
    ) {

        return tradeService.createTrade(request);
    }

    // Execute trade
    @PostMapping("/{id}/execute")
    public Trade executeTrade(
            @PathVariable("id") String tradeId,
            @Valid @RequestBody TradeTimeRequest request
    ) {

        return tradeService.executeTrade(
                tradeId,
                request.timestamp()
        );
    }

    // Settle trade
    @PostMapping("/{id}/settle")
    public Trade settleTrade(
            @PathVariable("id") String tradeId,
            @Valid @RequestBody TradeTimeRequest request
    ) {

        return tradeService.settleTrade(
                tradeId,
                request.timestamp()
        );
    }
}
