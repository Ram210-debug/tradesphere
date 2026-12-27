package com.tradesphere.backend.repository;

import com.tradesphere.backend.model.Trade;

import org.springframework.data.mongodb.repository.MongoRepository;

public interface TradeRepository
        extends MongoRepository<Trade, String> {

}
