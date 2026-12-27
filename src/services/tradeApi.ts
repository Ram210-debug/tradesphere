import type { Trade } from "../types/Trade";
import { gql } from "@apollo/client";
import apolloClient from "./apolloClient";

// Trade request interface
export interface TradeRequest {
    company: string;
    tradeType: "BUY" | "SELL";
    quantity: number;
    price: number;
    commission: number;
}

// GraphQL response type
type GraphQLTrade = Omit<
    Trade,
    "price" | "commission" | "tradeAmount" | "netAmount"
> & {
    price: string;
    commission: string;
    tradeAmount: string;
    netAmount: string;
};

// Response interfaces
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

// Reusable GraphQL fragment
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
    }
`;

// Retrieve all trades
const GET_TRADES = gql`
    query GetTrades {
        trades {
            ...TradeFields
        }
    }

    ${TRADE_FIELDS}
`;

// Create trade mutation
const CREATE_TRADE = gql`
    mutation CreateTrade($input: TradeInput!) {
        createTrade(input: $input) {
            ...TradeFields
        }
    }

    ${TRADE_FIELDS}
`;

// Execute trade mutation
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

// Settle trade mutation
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

// Convert GraphQL response to existing Trade type
function mapGraphQLTrade(trade: GraphQLTrade): Trade {

    return {
        tradeId: trade.tradeId,
        company: trade.company,
        tradeType: trade.tradeType,
        quantity: trade.quantity,

        price: Number(trade.price),
        commission: Number(trade.commission),
        tradeAmount: Number(trade.tradeAmount),
        netAmount: Number(trade.netAmount),

        orderPlacedAt: trade.orderPlacedAt,
        executedAt: trade.executedAt,
        settlementDate: trade.settlementDate,

        cashDebitedAt: trade.cashDebitedAt,
        cashCreditedAt: trade.cashCreditedAt,

        sharesDebitedAt: trade.sharesDebitedAt,
        sharesCreditedAt: trade.sharesCreditedAt,

        commissionDebitedAt: trade.commissionDebitedAt,
        settledAt: trade.settledAt,

        status: trade.status
    };
}

// Retrieve all trades
export async function getTrades(): Promise<Trade[]> {

    const result =
        await apolloClient.query<GetTradesResponse>({
            query: GET_TRADES,
            fetchPolicy: "no-cache"
        });

    if (!result.data) {
        throw new Error("Unable to retrieve trades.");
    }

    return result.data.trades.map(mapGraphQLTrade);
}

// Submit BUY or SELL order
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
            },

            fetchPolicy: "no-cache"
        });

    if (!result.data?.createTrade) {
        throw new Error("Unable to create trade.");
    }

    return mapGraphQLTrade(result.data.createTrade);
}

// Execute trade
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
            },

            fetchPolicy: "no-cache"
        });

    if (!result.data?.executeTrade) {
        throw new Error("Unable to execute trade.");
    }

    return mapGraphQLTrade(result.data.executeTrade);
}

// Settle trade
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
            },

            fetchPolicy: "no-cache"
        });

    if (!result.data?.settleTrade) {
        throw new Error("Unable to settle trade.");
    }

    return mapGraphQLTrade(result.data.settleTrade);
}