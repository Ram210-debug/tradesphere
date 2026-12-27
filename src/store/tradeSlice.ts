import {
    createSlice,
    createAsyncThunk,
    isAnyOf
} from "@reduxjs/toolkit";

import type { Trade } from "../types/Trade";

import type { TradeRequest } from "../services/tradeApi";

import * as tradeApi from "../services/tradeApi";


interface TradeState {

    trades: Trade[];

    loading: boolean;

    saving: boolean;

    loaded: boolean;

    error: string | null;
}


const initialState: TradeState = {

    trades: [],

    loading: false,

    saving: false,

    loaded: false,

    error: null
};


// GET ALL TRADES

export const fetchTrades = createAsyncThunk<
    Trade[],
    void,
    { state: { trade: TradeState } }
>(

    "trade/fetchTrades",

    async () => {

        return await tradeApi.getTrades();
    },

    {
        condition: (_, { getState }) => {

            return !getState().trade.loading &&
                !getState().trade.saving;
        }
    }
);


// CREATE TRADE

export const submitTrade = createAsyncThunk(

    "trade/submitTrade",

    async (request: TradeRequest) => {

        return await tradeApi.createTrade(request);
    }
);


// EXECUTE TRADE

export const executeTrade = createAsyncThunk(

    "trade/executeTrade",

    async (request: {
        tradeId: string;
        timestamp: string;
    }) => {

        return await tradeApi.executeTrade(
            request.tradeId,
            request.timestamp
        );
    }
);


// SETTLE TRADE

export const settleTrade = createAsyncThunk(

    "trade/settleTrade",

    async (request: {
        tradeId: string;
        timestamp: string;
    }) => {

        return await tradeApi.settleTrade(
            request.tradeId,
            request.timestamp
        );
    }
);


// Update the corresponding Redux record
function updateTrade(state: TradeState, trade: Trade) {

    const index = state.trades.findIndex(
        (item) => item.tradeId === trade.tradeId
    );

    if (index === -1) {

        state.trades.push(trade);

    } else {

        state.trades[index] = trade;
    }
}


// REDUX SLICE

const tradeSlice = createSlice({

    name: "trade",

    initialState,

    reducers: {},

    extraReducers: (builder) => {

        builder

            // Retrieve trades
            .addCase(fetchTrades.pending, (state) => {

                state.loading = true;
                state.error = null;
            })

            .addCase(fetchTrades.fulfilled, (state, action) => {

                state.loading = false;
                state.loaded = true;
                state.trades = action.payload;
            })

            .addCase(fetchTrades.rejected, (state, action) => {

                state.loading = false;
                state.error =
                    action.error.message || "Unable to load trades";
            })


            // Create trade
            .addCase(submitTrade.fulfilled, (state, action) => {

                updateTrade(state, action.payload);
            })


            // Execute trade
            .addCase(executeTrade.fulfilled, (state, action) => {

                updateTrade(state, action.payload);
            })


            // Settle trade
            .addCase(settleTrade.fulfilled, (state, action) => {

                updateTrade(state, action.payload);
            })


            // Handle pending write requests
            .addMatcher(

                isAnyOf(
                    submitTrade.pending,
                    executeTrade.pending,
                    settleTrade.pending
                ),

                (state) => {

                    state.saving = true;
                    state.error = null;
                }
            )


            // Handle successful write requests
            .addMatcher(

                isAnyOf(
                    submitTrade.fulfilled,
                    executeTrade.fulfilled,
                    settleTrade.fulfilled
                ),

                (state) => {

                    state.saving = false;
                }
            )


            // Handle failed write requests
            .addMatcher(

                isAnyOf(
                    submitTrade.rejected,
                    executeTrade.rejected,
                    settleTrade.rejected
                ),

                (state, action) => {

                    state.saving = false;

                    state.error =
                        action.error.message ||
                        "Trade operation failed";
                }
            );
    }
});

export default tradeSlice.reducer;