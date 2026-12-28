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

import TradeBlotter from "./TradeBlotter";
import { useAuth } from "../context/AuthContext";

import {
    useAppDispatch,
    useAppSelector
} from "../store/hooks";

import {
    submitTrade,
    executeTrade as executeTradeAction,
    settleTrade as settleTradeAction
} from "../store/tradeSlice";

function TradeOrder() {

    const { hasRole } = useAuth();
    const isTrader = hasRole("ROLE_TRADER");
    const isSettlementOfficer = hasRole("ROLE_SETTLEMENT_OFFICER");

    // REDUX STATE

    const {
        trades,
        loading,
        saving,
        loaded
    } = useAppSelector(
        (state) => state.trade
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


    // INITIAL ACCOUNT INFORMATION

    const initialBalance = 10000;
    const initialShares = 150;


    // CALCULATE SETTLED CASH

    const settledBalance = trades
        .filter((trade) => trade.status === "SETTLED")
        .reduce(
            (balance, trade) =>
                trade.tradeType === "BUY"
                    ? balance - trade.netAmount
                    : balance + trade.netAmount,
            initialBalance
        );


    // CALCULATE RESERVED CASH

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


    // CALCULATE SETTLED SHARES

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


    // CALCULATE RESERVED SHARES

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


    // CALCULATE TOTAL COMMISSION

    const totalCommission = trades
        .filter((trade) => trade.status === "SETTLED")
        .reduce(
            (total, trade) => total + trade.commission,
            0
        );


    // TRANSACTION PREVIEW CALCULATIONS

    const tradeAmount = quantity * price;

    const netAmount = tradeType === "BUY"
        ? tradeAmount + commission
        : tradeAmount - commission;


    // ERROR HANDLING FUNCTION

    function getErrorMessage(error: unknown): string {

        if (typeof error === "string") {
            return error;
        }

        if (
            typeof error === "object" &&
            error !== null &&
            "message" in error &&
            typeof error.message === "string"
        ) {

            return error.message;
        }

        return "Unable to process trade request.";
    }


    // FUNCTION 1: SUBMIT ORDER TO BACKEND

    async function handleSubmit(
        e: FormEvent<HTMLFormElement>
    ) {

        e.preventDefault();

        if (!isTrader) {
            setMessage("Only traders can submit orders.");
            return;
        }

        if (loading || saving || !loaded) {
            return;
        }

        setOrderDate("");
        setMessage("");

        try {

            // Send order details to Spring Boot
            const trade = await dispatch(

                submitTrade({

                    company: company.trim(),

                    tradeType: tradeType,

                    quantity: quantity,

                    price: price,

                    commission: commission
                })

            ).unwrap();

            // Backend-generated order timestamp
            setOrderDate(trade.orderPlacedAt);

            setMessage(
                "Trade order submitted successfully."
            );

        } catch (error) {

            setMessage(getErrorMessage(error));
        }
    }


    // FUNCTION 2: EXECUTE TRADE THROUGH BACKEND

    async function executeTrade(
        tradeId: string,
        executionTime: string
    ) {

        if (!isTrader) {
            setMessage("Only traders can execute orders.");
            return;
        }

        if (loading || saving || !loaded) {
            return;
        }

        setMessage("");

        try {

            const executionDate = new Date(executionTime);

            if (Number.isNaN(executionDate.getTime())) {

                throw new Error("Invalid execution time.");
            }

            // Send execution request to Spring Boot
            await dispatch(

                executeTradeAction({

                    tradeId: tradeId,

                    timestamp: executionDate.toISOString()
                })

            ).unwrap();

            setMessage("Trade executed successfully.");

        } catch (error) {

            setMessage(getErrorMessage(error));
        }
    }


    // FUNCTION 3: SETTLE TRADE THROUGH BACKEND

    async function settleTrade(
        tradeId: string,
        settlementTime: string
    ) {

        if (!isSettlementOfficer) {
            setMessage("Only settlement officers can settle orders.");
            return;
        }

        if (loading || saving || !loaded) {
            return;
        }

        setMessage("");

        try {

            const settlementDate = new Date(settlementTime);

            if (Number.isNaN(settlementDate.getTime())) {

                throw new Error("Invalid settlement time.");
            }

            // Send settlement request to Spring Boot
            await dispatch(

                settleTradeAction({

                    tradeId: tradeId,

                    timestamp: settlementDate.toISOString()
                })

            ).unwrap();

            setMessage("Trade settled successfully.");

        } catch (error) {

            setMessage(getErrorMessage(error));
        }
    }


    // APPLICATION UI

    return (

        <Box>

            <Typography variant="h4" sx={{ mb: 3 }}>
                Trade Orders
            </Typography>

            {!loaded && (

                <Alert severity="info" sx={{ mb: 3 }}>

                    {loading
                        ? "Loading trade records from backend..."
                        : "Trade records have not been loaded. Check the backend connection."}

                </Alert>
            )}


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
                            {loaded
                                ? `$${settledBalance.toFixed(2)}`
                                : "-"}
                        </Typography>

                    </CardContent>

                </Card>


                <Card>

                    <CardContent>

                        <Typography color="text.secondary">
                            Reserved Cash
                        </Typography>

                        <Typography
                            variant="h4"
                            color="warning.main"
                        >
                            {loaded
                                ? `$${reservedCash.toFixed(2)}`
                                : "-"}
                        </Typography>

                    </CardContent>

                </Card>


                <Card>

                    <CardContent>

                        <Typography color="text.secondary">
                            Available Cash
                        </Typography>

                        <Typography
                            variant="h4"
                            color="success.main"
                        >
                            {loaded
                                ? `$${availableBalance.toFixed(2)}`
                                : "-"}
                        </Typography>

                    </CardContent>

                </Card>


                <Card>

                    <CardContent>

                        <Typography color="text.secondary">
                            Total {accountCompany} Shares
                        </Typography>

                        <Typography variant="h4">
                            {loaded ? settledShares : "-"}
                        </Typography>

                    </CardContent>

                </Card>


                <Card>

                    <CardContent>

                        <Typography color="text.secondary">
                            Reserved Shares
                        </Typography>

                        <Typography variant="h4">
                            {loaded ? reservedShares : "-"}
                        </Typography>

                    </CardContent>

                </Card>


                <Card>

                    <CardContent>

                        <Typography color="text.secondary">
                            Available Shares
                        </Typography>

                        <Typography
                            variant="h4"
                            color="success.main"
                        >
                            {loaded ? availableShares : "-"}
                        </Typography>

                    </CardContent>

                </Card>

            </Box>


            {/* TRADE ORDER FORM — traders only */}

            {!isTrader && (
                <Alert severity="info" sx={{ mb: 3 }}>
                    {isSettlementOfficer
                        ? "Settlement Officer: review the trade blotter and settle executed trades."
                        : "You have read-only access to trade orders."}
                </Alert>
            )}

            {isTrader && (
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
                                        htmlInput: {
                                            min: 1,
                                            step: 1
                                        }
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
                                        htmlInput: {
                                            min: 0.01,
                                            step: 0.01
                                        }
                                    }}
                                    fullWidth
                                />


                                <TextField
                                    label="Brokerage Commission ($)"
                                    type="number"
                                    value={commission}
                                    onChange={(e) =>
                                        setCommission(Number(e.target.value))
                                    }
                                    slotProps={{
                                        htmlInput: {
                                            min: 0,
                                            step: 0.01
                                        }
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

                                disabled={loading || saving || !loaded}

                                color={
                                    tradeType === "BUY"
                                        ? "success"
                                        : "error"
                                }
                            >

                                {saving
                                    ? "Processing..."
                                    : `Submit ${tradeType} Order`}

                            </Button>


                        </Box>

                    </CardContent>

                </Card>
            )}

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

                    {new Date(
                        orderDate
                    ).toLocaleString()}

                </Typography>

            )}



            {/* BROKERAGE SUMMARY */}

            <Card sx={{ mb: 4 }}>

                <CardContent>

                    <Typography color="text.secondary">
                        Total Brokerage Commission Paid
                    </Typography>

                    <Typography variant="h4">
                        {loaded
                            ? `$${totalCommission.toFixed(2)}`
                            : "-"}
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

                        actionsDisabled={loading || saving || !loaded}

                    />

                </CardContent>

            </Card>

        </Box>
    );
}

export default TradeOrder;
