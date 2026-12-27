import type { Trade } from "../types/Trade";

const BASE_URL = "/api/trades";

export interface TradeRequest {

    company: string;

    tradeType: "BUY" | "SELL";

    quantity: number;

    price: number;

    commission: number;
}

// Common HTTP request function
async function request<T>(
    url: string,
    options?: RequestInit
): Promise<T> {

    const response = await fetch(url, options);

    if (!response.ok) {

        const error = await response.json().catch(() => null);

        throw new Error(
            error?.detail ||
            error?.message ||
            error?.error ||
            `Request failed: ${response.status}`
        );
    }

    return response.json();
}


// Retrieve all trades
export function getTrades(): Promise<Trade[]> {

    return request<Trade[]>(BASE_URL);
}


// Submit order
export function createTrade(
    trade: TradeRequest
): Promise<Trade> {

    return request<Trade>(BASE_URL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(trade)
    });
}


// Execute trade
export function executeTrade(
    tradeId: string,
    timestamp: string
): Promise<Trade> {

    return request<Trade>(
        `${BASE_URL}/${tradeId}/execute`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({ timestamp })
        }
    );
}


// Settle trade
export function settleTrade(
    tradeId: string,
    timestamp: string
): Promise<Trade> {

    return request<Trade>(
        `${BASE_URL}/${tradeId}/settle`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({ timestamp })
        }
    );
}