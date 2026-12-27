import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { Trade } from "../types/Trade";

interface TradeState {
    trades: Trade[];
}

const initialState: TradeState = {
    trades: []
};

const tradeSlice = createSlice({

    name: "trade",

    initialState,

    reducers: {

        addTrade: (state, action: PayloadAction<Trade>) => {

            state.trades.push(action.payload);
        },

        executeTrade: (
            state,
            action: PayloadAction<{
                tradeId: string;
                executedAt: string;
                settlementDate: string;
            }>
        ) => {

            const trade = state.trades.find(
                (item) =>
                    item.tradeId === action.payload.tradeId
            );

            if (trade && trade.status === "PENDING") {

                trade.status = "EXECUTED";

                trade.executedAt =
                    action.payload.executedAt;

                trade.settlementDate =
                    action.payload.settlementDate;
            }
        },

        settleTrade: (
            state,
            action: PayloadAction<{
                tradeId: string;
                settledAt: string;
            }>
        ) => {

            const trade = state.trades.find(
                (item) =>
                    item.tradeId === action.payload.tradeId
            );

            if (trade && trade.status === "EXECUTED") {

                const time = action.payload.settledAt;

                trade.status = "SETTLED";
                trade.settledAt = time;

                if (trade.tradeType === "BUY") {

                    trade.cashDebitedAt = time;
                    trade.sharesCreditedAt = time;

                } else {

                    trade.cashCreditedAt = time;
                    trade.sharesDebitedAt = time;
                }

                trade.commissionDebitedAt =
                    trade.commission > 0 ? time : null;
            }
        }
    }
});

export const {
    addTrade,
    executeTrade,
    settleTrade
} = tradeSlice.actions;

export default tradeSlice.reducer;