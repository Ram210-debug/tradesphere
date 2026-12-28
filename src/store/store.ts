import { configureStore } from "@reduxjs/toolkit";

import tradeReducer from "./tradeSlice";

// Create a new Redux store for each authenticated session
export function createAppStore() {

    return configureStore({

        reducer: {

            trade: tradeReducer

        }
    });
}

// Type definitions
export type AppStore =
    ReturnType<typeof createAppStore>;

export type RootState =
    ReturnType<AppStore["getState"]>;

export type AppDispatch =
    AppStore["dispatch"];