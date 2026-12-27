import {
    Box,
    Typography,
    Card,
    CardContent,
    TextField,
    MenuItem,
    Button,
    Divider,
    Alert
} from "@mui/material";
import { useState } from "react";
import type { FormEvent } from "react";
import type { Trade } from "../types/Trade";

import TradeBlotter from "./TradeBlotter";
import { calculateSettlementDate } from "../utils/settlement";

import {
    useAppDispatch,
    useAppSelector
} from "../store/hooks";

import {
    addTrade,
    executeTrade as executeTradeAction,
    settleTrade as settleTradeAction
} from "../store/tradeSlice";

function TradeOrder() {

    // REDUX STATE
    const trades = useAppSelector(
        (state) => state.trade.trades
    );

    const dispatch = useAppDispatch();

    // LOCAL COMPONENT STATE
    const [company, setCompany] = useState("");
    const [tradeType, setTradeType] =
        useState<"BUY" | "SELL">("BUY");

    const [quantity, setQuantity] = useState(0);
    const [price, setPrice] = useState(0);
    const [commission, setCommission] = useState(0);

    const [message, setMessage] = useState("");
    const [orderDate, setOrderDate] = useState("");

    // Initial account information
    const initialBalance = 10000;
    const initialShares = 150;

    // Calculate settled cash
    const settledBalance = trades
        .filter((trade) => trade.status === "SETTLED")
        .reduce(
            (balance, trade) =>
                trade.tradeType === "BUY"
                    ? balance - trade.netAmount
                    : balance + trade.netAmount,
            initialBalance
        );

    // Calculate reserved cash
    const reservedCash = trades
        .filter((trade) =>
            trade.tradeType === "BUY" &&
            (
                trade.status === "PENDING" ||
                trade.status === "EXECUTED"
            )
        )
        .reduce(
            (total, trade) => total + trade.netAmount,
            0
        );

    const availableBalance = settledBalance - reservedCash;

    // Calculate settled shares
    function getSettledShares(companyName: string) {

        const name = companyName.trim().toLowerCase();

        const startingShares =
            name === "fiserv" ? initialShares : 0;

        return trades
            .filter((trade) =>
                trade.status === "SETTLED" &&
                trade.company.toLowerCase() === name
            )
            .reduce(
                (shares, trade) =>
                    trade.tradeType === "BUY"
                        ? shares + trade.quantity
                        : shares - trade.quantity,
                startingShares
            );
    }

    // Calculate reserved shares
    function getReservedShares(companyName: string) {

        return trades
            .filter((trade) =>
                trade.company.toLowerCase() ===
                companyName.trim().toLowerCase() &&
                trade.tradeType === "SELL" &&
                (
                    trade.status === "PENDING" ||
                    trade.status === "EXECUTED"
                )
            )
            .reduce(
                (total, trade) => total + trade.quantity,
                0
            );
    }

    const accountCompany = company.trim() || "Fiserv";

    const settledShares = getSettledShares(accountCompany);

    const reservedShares = getReservedShares(accountCompany);
    const availableShares = settledShares - reservedShares;

    // Calculate total commission
    const totalCommission = trades
        .filter((trade) => trade.status === "SETTLED")
        .reduce(
            (total, trade) => total + trade.commission,
            0
        );

    // Transaction calculations
    const tradeAmount = quantity * price;

    const netAmount = tradeType === "BUY"
        ? tradeAmount + commission
        : tradeAmount - commission;


    // FUNCTION 1: SUBMIT ORDER

    function handleSubmit(e: FormEvent<HTMLFormElement>) {

        e.preventDefault();
        setOrderDate("");

        if (company.trim() === "") {
            setMessage("Please enter a company name.");
            return;
        }

        if (
            !Number.isInteger(quantity) ||
            quantity <= 0 ||
            !Number.isFinite(price) ||
            price <= 0
        ) {
            setMessage("Invalid quantity or share price.");
            return;
        }

        if (!Number.isFinite(commission) || commission < 0) {
            setMessage("Invalid brokerage commission.");
            return;
        }

        if (
            !Number.isFinite(tradeAmount) ||
            !Number.isFinite(netAmount)
        ) {
            setMessage("Invalid transaction amount.");
            return;
        }

        if (
            tradeType === "BUY" &&
            netAmount > availableBalance
        ) {
            setMessage("Insufficient funds.");
            return;
        }

        const companyAvailableShares =
            getSettledShares(company) -
            getReservedShares(company);

        if (
            tradeType === "SELL" &&
            quantity > companyAvailableShares
        ) {
            setMessage("Insufficient share holdings.");
            return;
        }

        if (tradeType === "SELL" && netAmount < 0) {
            setMessage("Commission exceeds trade amount.");
            return;
        }

        const currentTime = new Date().toISOString();

        const newTrade: Trade = {

            tradeId: crypto.randomUUID(),
            company: company.trim(),
            tradeType: tradeType,
            quantity: quantity,
            price: price,
            commission: commission,
            tradeAmount: tradeAmount,
            netAmount: netAmount,

            orderPlacedAt: currentTime,
            executedAt: null,
            settlementDate: null,

            cashDebitedAt: null,
            cashCreditedAt: null,

            sharesDebitedAt: null,
            sharesCreditedAt: null,

            commissionDebitedAt: null,
            settledAt: null,

            status: "PENDING"
        };

        // Store the trade in Redux
        dispatch(addTrade(newTrade));

        setOrderDate(currentTime);
        setMessage("Trade order submitted successfully.");
    }


    // FUNCTION 2: EXECUTE TRADE

    function executeTrade(
        tradeId: string,
        executionTime: string
    ) {

        const trade = trades.find(
            (item) => item.tradeId === tradeId
        );

        if (!trade || trade.status !== "PENDING") {
            setMessage("Trade is not eligible for execution.");
            return;
        }

        const executionDate = new Date(executionTime);

        if (Number.isNaN(executionDate.getTime())) {
            setMessage("Invalid execution date.");
            return;
        }

        if (executionDate < new Date(trade.orderPlacedAt)) {
            setMessage("Execution cannot occur before order placement.");
            return;
        }

        if (
            executionDate.getDay() === 0 ||
            executionDate.getDay() === 6
        ) {
            setMessage("Weekend execution is not supported.");
            return;
        }

        const settlementDate =
            calculateSettlementDate(executionDate);

        // Dispatch execution action
        dispatch(executeTradeAction({

            tradeId: tradeId,

            executedAt: executionDate.toISOString(),

            settlementDate: settlementDate
        }));

        setMessage("Trade executed successfully.");
    }


    // FUNCTION 3: SETTLE TRADE

    function settleTrade(
        tradeId: string,
        settlementTime: string
    ) {

        const trade = trades.find(
            (item) => item.tradeId === tradeId
        );

        if (!trade || trade.status !== "EXECUTED") {
            setMessage("Trade is not eligible for settlement.");
            return;
        }

        if (!trade.settlementDate || !trade.executedAt) {
            setMessage("Missing execution or settlement details.");
            return;
        }

        const settlementDate = new Date(settlementTime);

        if (Number.isNaN(settlementDate.getTime())) {
            setMessage("Invalid settlement date.");
            return;
        }

        if (
            settlementDate <
            new Date(`${trade.settlementDate}T00:00:00`)
        ) {
            setMessage("Settlement date has not been reached.");
            return;
        }

        if (settlementDate < new Date(trade.executedAt)) {
            setMessage("Settlement cannot occur before execution.");
            return;
        }

        if (
            settlementDate.getDay() === 0 ||
            settlementDate.getDay() === 6
        ) {
            setMessage("Weekend settlement is not supported.");
            return;
        }

        // Dispatch settlement action
        dispatch(settleTradeAction({

            tradeId: tradeId,

            settledAt: settlementDate.toISOString()
        }));

        setMessage("Trade settled successfully.");
    }


    // APPLICATION UI

    return (

        <Box>

            <Typography variant="h4" sx={{ mb: 3 }}>
                Trade Orders
            </Typography>

            {/* CUSTOMER ACCOUNT CARDS */}

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)",
                        lg: "repeat(3, 1fr)"
                    },

                    gap: 2,
                    mb: 4
                }}
            >

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Settled Cash
                        </Typography>

                        <Typography variant="h4">
                            ${settledBalance.toFixed(2)}
                        </Typography>

                    </CardContent>
                </Card>

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Reserved Cash
                        </Typography>

                        <Typography variant="h4" color="warning.main">
                            ${reservedCash.toFixed(2)}
                        </Typography>

                    </CardContent>
                </Card>

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Available Cash
                        </Typography>

                        <Typography variant="h4" color="success.main">
                            ${availableBalance.toFixed(2)}
                        </Typography>

                    </CardContent>
                </Card>

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Total {accountCompany} Shares
                        </Typography>

                        <Typography variant="h4">
                            {settledShares}
                        </Typography>

                    </CardContent>
                </Card>

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Reserved Shares
                        </Typography>

                        <Typography variant="h4">
                            {reservedShares}
                        </Typography>

                    </CardContent>
                </Card>

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Available Shares
                        </Typography>

                        <Typography variant="h4" color="success.main">
                            {availableShares}
                        </Typography>

                    </CardContent>
                </Card>

            </Box>


            {/* TRADE ORDER FORM */}

            <Card sx={{ mb: 4 }}>

                <CardContent>

                    <Typography variant="h5" sx={{ mb: 3 }}>
                        Create Trade Order
                    </Typography>

                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                    >

                        <Box
                            sx={{
                                display: "grid",

                                gridTemplateColumns: {
                                    xs: "1fr",
                                    sm: "repeat(2, 1fr)"
                                },

                                gap: 3
                            }}
                        >

                            <TextField
                                label="Company Name"
                                value={company}
                                onChange={(e) =>
                                    setCompany(e.target.value)
                                }
                                required
                                fullWidth
                            />

                            <TextField
                                select
                                label="Trade Type"
                                value={tradeType}
                                onChange={(e) =>
                                    setTradeType(
                                        e.target.value as "BUY" | "SELL"
                                    )
                                }
                                fullWidth
                            >

                                <MenuItem value="BUY">
                                    BUY
                                </MenuItem>

                                <MenuItem value="SELL">
                                    SELL
                                </MenuItem>

                            </TextField>

                            <TextField
                                label="Quantity"
                                type="number"
                                value={quantity}
                                onChange={(e) =>
                                    setQuantity(Number(e.target.value))
                                }
                                slotProps={{
                                    htmlInput: { min: 1, step: 1 }
                                }}
                                fullWidth
                            />

                            <TextField
                                label="Price per Share ($)"
                                type="number"
                                value={price}
                                onChange={(e) =>
                                    setPrice(Number(e.target.value))
                                }
                                slotProps={{
                                    htmlInput: { min: 0.01, step: 0.01 }
                                }}
                                fullWidth
                            />

                            <TextField
                                label="Brokerage Commission ($)"
                                type="number"
                                value={commission}
                                onChange={(e) =>
                                    setCommission(
                                        Number(e.target.value)
                                    )
                                }
                                slotProps={{
                                    htmlInput: { min: 0, step: 0.01 }
                                }}
                                fullWidth
                            />

                        </Box>

                        <Divider sx={{ my: 3 }} />

                        <Typography variant="h6">
                            Trade Amount: ${tradeAmount.toFixed(2)}
                        </Typography>

                        <Typography
                            variant="h5"
                            color="primary"
                            sx={{ my: 2 }}
                        >
                            {tradeType === "BUY"
                                ? "Total Payable"
                                : "Net Proceeds"}:
                            ${netAmount.toFixed(2)}
                        </Typography>

                        <Button
                            type="submit"
                            variant="contained"
                            size="large"
                            color={
                                tradeType === "BUY"
                                    ? "success"
                                    : "error"
                            }
                        >
                            Submit {tradeType} Order
                        </Button>

                        {message && (

                            <Alert
                                severity={
                                    message.includes("successfully")
                                        ? "success"
                                        : "error"
                                }
                                sx={{ mt: 2 }}
                            >
                                {message}
                            </Alert>

                        )}

                        {orderDate && (

                            <Typography
                                color="text.secondary"
                                sx={{ mt: 2 }}
                            >
                                Order Placed At:{" "}
                                {new Date(orderDate).toLocaleString()}
                            </Typography>

                        )}

                    </Box>

                </CardContent>

            </Card>


            {/* BROKERAGE SUMMARY */}

            <Card sx={{ mb: 4 }}>

                <CardContent>

                    <Typography color="text.secondary">
                        Total Brokerage Commission Paid
                    </Typography>

                    <Typography variant="h4">
                        ${totalCommission.toFixed(2)}
                    </Typography>

                </CardContent>

            </Card>


            {/* TRADE BLOTTER */}

            <Card>

                <CardContent>

                    <TradeBlotter
                        trades={trades}
                        onExecute={executeTrade}
                        onSettle={settleTrade}
                    />

                </CardContent>

            </Card>

        </Box>
    );
}

export default TradeOrder;