export interface Trade {

    tradeId: string;
    company: string;
    tradeType: "BUY" | "SELL";
    quantity: number;
    price: number;
    commission: number;
    tradeAmount: number;
    netAmount: number;
    orderPlacedAt: string;
    createdBy: string | null;
    executedBy: string | null;
    settledBy: string | null;

    executionRecordedAt: string | null;
    settlementRecordedAt: string | null;

    executedAt: string | null;
    settlementDate: string | null;

    cashDebitedAt: string | null;
    cashCreditedAt: string | null;

    sharesDebitedAt: string | null;
    sharesCreditedAt: string | null;

    commissionDebitedAt: string | null;
    settledAt: string | null;

    status: "PENDING" | "EXECUTED" | "SETTLED" | "FAILED";
}