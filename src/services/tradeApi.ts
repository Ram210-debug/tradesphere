import type { Trade } from "../types/Trade";
import { gql } from "@apollo/client";
import apolloClient from "./apolloClient";


// TRADE REQUEST INTERFACE

export interface TradeRequest {
    company: string;
    tradeType: "BUY" | "SELL";
    quantity: number;
    price: number;
    commission: number;
}


// GRAPHQL RESPONSE TYPE

type GraphQLTrade = Omit<
    Trade,
    "price" | "commission" | "tradeAmount" | "netAmount"
> & {
    price: string;
    commission: string;
    tradeAmount: string;
    netAmount: string;
};


// RESPONSE INTERFACES

interface GetTradesResponse {
    trades: GraphQLTrade[];
}

interface CreateTradeResponse {
    createTrade: GraphQLTrade;
}

interface ExecuteTradeResponse {
    executeTrade: GraphQLTrade;
}

interface SettleTradeResponse {
    settleTrade: GraphQLTrade;
}


// REUSABLE GRAPHQL FRAGMENT

const TRADE_FIELDS = gql`
    fragment TradeFields on Trade {

        tradeId
        company
        tradeType
        quantity
        price
        commission
        tradeAmount
        netAmount

        orderPlacedAt
        executedAt
        settlementDate

        cashDebitedAt
        cashCreditedAt

        sharesDebitedAt
        sharesCreditedAt

        commissionDebitedAt
        settledAt

        status

        createdBy
        executedBy
        settledBy
        executionRecordedAt
        settlementRecordedAt

    }
`;


// RETRIEVE ALL TRADES QUERY

const GET_TRADES = gql`
    query GetTrades {

        trades {
            ...TradeFields
        }

    }

    ${TRADE_FIELDS}
`;


// CREATE TRADE MUTATION

const CREATE_TRADE = gql`
    mutation CreateTrade($input: TradeInput!) {

        createTrade(input: $input) {
            ...TradeFields
        }

    }

    ${TRADE_FIELDS}
`;


// EXECUTE TRADE MUTATION

const EXECUTE_TRADE = gql`
    mutation ExecuteTrade(
        $tradeId: ID!,
        $timestamp: String!
    ) {

        executeTrade(
            tradeId: $tradeId,
            timestamp: $timestamp
        ) {
            ...TradeFields
        }

    }

    ${TRADE_FIELDS}
`;


// SETTLE TRADE MUTATION

const SETTLE_TRADE = gql`
    mutation SettleTrade(
        $tradeId: ID!,
        $timestamp: String!
    ) {

        settleTrade(
            tradeId: $tradeId,
            timestamp: $timestamp
        ) {
            ...TradeFields
        }

    }

    ${TRADE_FIELDS}
`;


// CONVERT GRAPHQL RESPONSE TO FRONTEND TRADE TYPE

function mapGraphQLTrade(trade: GraphQLTrade): Trade {

    return {

        tradeId: trade.tradeId,
        company: trade.company,
        tradeType: trade.tradeType,
        quantity: trade.quantity,

        // Convert financial strings into numbers

        price: Number(trade.price),
        commission: Number(trade.commission),
        tradeAmount: Number(trade.tradeAmount),
        netAmount: Number(trade.netAmount),

        // Trade lifecycle timestamps

        orderPlacedAt: trade.orderPlacedAt,
        executedAt: trade.executedAt,
        settlementDate: trade.settlementDate,

        // Cash transaction timestamps

        cashDebitedAt: trade.cashDebitedAt,
        cashCreditedAt: trade.cashCreditedAt,

        // Share transaction timestamps

        sharesDebitedAt: trade.sharesDebitedAt,
        sharesCreditedAt: trade.sharesCreditedAt,

        // Commission and settlement timestamps

        commissionDebitedAt: trade.commissionDebitedAt,
        settledAt: trade.settledAt,

        // Trade status

        status: trade.status,

        // Audit information

        createdBy: trade.createdBy ?? null,
        executedBy: trade.executedBy ?? null,
        settledBy: trade.settledBy ?? null,

        executionRecordedAt:
            trade.executionRecordedAt ?? null,

        settlementRecordedAt:
            trade.settlementRecordedAt ?? null

    };
}


// RETRIEVE ALL TRADES

export async function getTrades(): Promise<Trade[]> {

    const result = await apolloClient.query<GetTradesResponse>({

        query: GET_TRADES,

        fetchPolicy: "no-cache"

    });

    if (!result.data) {

        throw new Error(
            "No trade data received from GraphQL."
        );
    }

    return result.data.trades.map(mapGraphQLTrade);
}


// CREATE A NEW TRADE

export async function createTrade(
    trade: TradeRequest
): Promise<Trade> {

    const result =
        await apolloClient.mutate<CreateTradeResponse>({

            mutation: CREATE_TRADE,

            variables: {

                input: {

                    company: trade.company,

                    tradeType: trade.tradeType,

                    quantity: trade.quantity,

                    price: String(trade.price),

                    commission: String(trade.commission)

                }

            }

        });

    if (!result.data?.createTrade) {

        throw new Error(
            "Failed to create trade."
        );
    }

    return mapGraphQLTrade(
        result.data.createTrade
    );
}


// EXECUTE TRADE

export async function executeTrade(
    tradeId: string,
    timestamp: string
): Promise<Trade> {

    const result =
        await apolloClient.mutate<ExecuteTradeResponse>({

            mutation: EXECUTE_TRADE,

            variables: {

                tradeId,

                timestamp

            }

        });

    if (!result.data?.executeTrade) {

        throw new Error(
            "Failed to execute trade."
        );
    }

    return mapGraphQLTrade(
        result.data.executeTrade
    );
}


// SETTLE TRADE

export async function settleTrade(
    tradeId: string,
    timestamp: string
): Promise<Trade> {

    const result =
        await apolloClient.mutate<SettleTradeResponse>({

            mutation: SETTLE_TRADE,

            variables: {

                tradeId,

                timestamp

            }

        });

    if (!result.data?.settleTrade) {

        throw new Error(
            "Failed to settle trade."
        );
    }

    return mapGraphQLTrade(
        result.data.settleTrade
    );
}