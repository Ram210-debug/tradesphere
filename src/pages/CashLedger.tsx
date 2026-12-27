import { useAppSelector } from "../store/hooks";

import {
    Box,
    Typography,
    Card,
    CardContent,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper
} from "@mui/material";

interface LedgerEntry {

    id: string;
    tradeId: string;
    timestamp: string;
    description: string;
    debit: number;
    credit: number;
}

function CashLedger() {

    const trades = useAppSelector(
        (state) => state.trade.trades
    );

    const initialBalance = 10000;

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

    // Construct individual ledger entries
    const entries: LedgerEntry[] = [];

    trades
        .filter((trade) => trade.status === "SETTLED")
        .forEach((trade) => {

            // Cash debit for BUY transaction
            if (
                trade.tradeType === "BUY" &&
                trade.cashDebitedAt
            ) {

                entries.push({

                    id: `${trade.tradeId}-BUY`,

                    tradeId: trade.tradeId,

                    timestamp: trade.cashDebitedAt,

                    description: `${trade.company} Purchase`,

                    debit: trade.tradeAmount,

                    credit: 0
                });
            }

            // Cash credit for SELL transaction
            if (
                trade.tradeType === "SELL" &&
                trade.cashCreditedAt
            ) {

                entries.push({

                    id: `${trade.tradeId}-SELL`,

                    tradeId: trade.tradeId,

                    timestamp: trade.cashCreditedAt,

                    description: `${trade.company} Sale`,

                    debit: 0,

                    credit: trade.tradeAmount
                });
            }

            // Separate brokerage commission entry
            if (
                trade.commission > 0 &&
                trade.commissionDebitedAt
            ) {

                entries.push({

                    id: `${trade.tradeId}-COMMISSION`,

                    tradeId: trade.tradeId,

                    timestamp: trade.commissionDebitedAt,

                    description:
                        `${trade.company} Brokerage Commission`,

                    debit: trade.commission,

                    credit: 0
                });
            }
        });

    // Sort transactions chronologically
    entries.sort(
        (a, b) =>
            new Date(a.timestamp).getTime() -
            new Date(b.timestamp).getTime()
    );

    // Calculate running account balance
    let runningBalance = initialBalance;

    const ledger = entries.map((entry) => {

        runningBalance =
            runningBalance + entry.credit - entry.debit;

        return {
            ...entry,
            balance: runningBalance
        };
    });

    const totalDebits = entries.reduce(
        (total, entry) => total + entry.debit,
        0
    );

    const totalCredits = entries.reduce(
        (total, entry) => total + entry.credit,
        0
    );

    const closingBalance =
        initialBalance + totalCredits - totalDebits;

    const availableCash = closingBalance - reservedCash;

    return (

        <Box>

            <Typography variant="h4" sx={{ mb: 3 }}>
                Cash Ledger
            </Typography>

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
                        <Typography>Opening Balance</Typography>

                        <Typography variant="h4">
                            ${initialBalance.toFixed(2)}
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Typography>Total Debits</Typography>

                        <Typography
                            variant="h4"
                            color="error.main"
                        >
                            ${totalDebits.toFixed(2)}
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Typography>Total Credits</Typography>

                        <Typography
                            variant="h4"
                            color="success.main"
                        >
                            ${totalCredits.toFixed(2)}
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Typography>Closing Balance</Typography>

                        <Typography variant="h4">
                            ${closingBalance.toFixed(2)}
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Typography>Reserved Cash</Typography>

                        <Typography
                            variant="h4"
                            color="warning.main"
                        >
                            ${reservedCash.toFixed(2)}
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Typography>Available Cash</Typography>

                        <Typography
                            variant="h4"
                            color="success.main"
                        >
                            ${availableCash.toFixed(2)}
                        </Typography>
                    </CardContent>
                </Card>

            </Box>

            <TableContainer component={Paper}>

                <Table>

                    <TableHead>

                        <TableRow>
                            <TableCell>Trade ID</TableCell>
                            <TableCell>Date & Time</TableCell>
                            <TableCell>Description</TableCell>
                            <TableCell>Debit</TableCell>
                            <TableCell>Credit</TableCell>
                            <TableCell>Balance</TableCell>
                        </TableRow>

                    </TableHead>

                    <TableBody>

                        {ledger.map((entry) => (

                            <TableRow key={entry.id}>

                                <TableCell>
                                    {entry.tradeId.slice(0, 8)}
                                </TableCell>

                                <TableCell>
                                    {new Date(
                                        entry.timestamp
                                    ).toLocaleString()}
                                </TableCell>

                                <TableCell>
                                    {entry.description}
                                </TableCell>

                                <TableCell
                                    sx={{ color: "error.main" }}
                                >
                                    ${entry.debit.toFixed(2)}
                                </TableCell>

                                <TableCell
                                    sx={{ color: "success.main" }}
                                >
                                    ${entry.credit.toFixed(2)}
                                </TableCell>

                                <TableCell>
                                    ${entry.balance.toFixed(2)}
                                </TableCell>

                            </TableRow>

                        ))}

                        {ledger.length === 0 && (

                            <TableRow>

                                <TableCell
                                    colSpan={6}
                                    align="center"
                                >
                                    No settled cash transactions.
                                </TableCell>

                            </TableRow>

                        )}

                    </TableBody>

                </Table>

            </TableContainer>

        </Box>
    );
}

export default CashLedger;