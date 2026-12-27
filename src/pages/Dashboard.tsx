import { useAppSelector } from "../store/hooks";

import {
    Box,
    Typography,
    Card,
    CardContent,
    Chip,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow
} from "@mui/material";

import ListAltIcon from "@mui/icons-material/ListAlt";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AccountBalanceWalletIcon
    from "@mui/icons-material/AccountBalanceWallet";

function Dashboard() {

    // Retrieve data from Redux
    const trades = useAppSelector(
        (state) => state.trade.trades
    );

    const pendingTrades = trades.filter(
        (trade) => trade.status === "PENDING"
    ).length;

    const executedTrades = trades.filter(
        (trade) => trade.status === "EXECUTED"
    ).length;

    const settledTrades = trades.filter(
        (trade) => trade.status === "SETTLED"
    ).length;

    const totalCommission = trades
        .filter((trade) => trade.status === "SETTLED")
        .reduce(
            (total, trade) => total + trade.commission,
            0
        );

    // Dashboard statistics
    const metrics = [

        {
            title: "Total Trades",
            value: trades.length,
            color: "#60a5fa",
            icon: <ListAltIcon />
        },

        {
            title: "Pending Trades",
            value: pendingTrades,
            color: "#fbbf24",
            icon: <AccessTimeIcon />
        },

        {
            title: "Executed Trades",
            value: executedTrades,
            color: "#a78bfa",
            icon: <ShowChartIcon />
        },

        {
            title: "Settled Trades",
            value: settledTrades,
            color: "#34d399",
            icon: <CheckCircleIcon />
        }
    ];

    // Latest five trades
    const recentTrades = trades.slice(-5).reverse();

    return (

        <Box>

            <Typography variant="h4" sx={{ mb: 1 }}>
                Trading Dashboard
            </Typography>

            <Typography
                color="text.secondary"
                sx={{ mb: 4 }}
            >
                Equity Trade Execution & Settlement Management
            </Typography>

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)",
                        lg: "repeat(4, 1fr)"
                    },

                    gap: 3
                }}
            >

                {metrics.map((metric) => (

                    <Card key={metric.title}>

                        <CardContent>

                            <Box
                                sx={{
                                    display: "flex",
                                    justifyContent:
                                        "space-between",
                                    color: metric.color
                                }}
                            >

                                <Typography color="text.secondary">
                                    {metric.title}
                                </Typography>

                                {metric.icon}

                            </Box>

                            <Typography
                                variant="h3"
                                sx={{
                                    mt: 2,
                                    color: metric.color
                                }}
                            >
                                {metric.value}
                            </Typography>

                        </CardContent>

                    </Card>

                ))}

            </Box>

            <Card sx={{ mt: 3 }}>

                <CardContent>

                    <AccountBalanceWalletIcon color="primary" />

                    <Typography color="text.secondary">
                        Total Brokerage Commission Paid
                    </Typography>

                    <Typography variant="h4">
                        ${totalCommission.toFixed(2)}
                    </Typography>

                </CardContent>

            </Card>

            <Typography variant="h5" sx={{ mt: 4, mb: 2 }}>
                Recent Trades
            </Typography>

            <TableContainer component={Paper}>

                <Table>

                    <TableHead>

                        <TableRow>
                            <TableCell>Trade ID</TableCell>
                            <TableCell>Company</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Quantity</TableCell>
                            <TableCell>Net Amount</TableCell>
                            <TableCell>Status</TableCell>
                        </TableRow>

                    </TableHead>

                    <TableBody>

                        {recentTrades.map((trade) => (

                            <TableRow key={trade.tradeId}>

                                <TableCell>
                                    {trade.tradeId.slice(0, 8)}
                                </TableCell>

                                <TableCell>
                                    {trade.company}
                                </TableCell>

                                <TableCell>

                                    <Chip
                                        label={trade.tradeType}
                                        color={
                                            trade.tradeType === "BUY"
                                                ? "success"
                                                : "error"
                                        }
                                        size="small"
                                    />

                                </TableCell>

                                <TableCell>
                                    {trade.quantity}
                                </TableCell>

                                <TableCell>
                                    ${trade.netAmount.toFixed(2)}
                                </TableCell>

                                <TableCell>

                                    <Chip
                                        label={trade.status}

                                        color={
                                            trade.status === "SETTLED"
                                                ? "success"
                                                : trade.status === "EXECUTED"
                                                    ? "info"
                                                    : trade.status === "FAILED"
                                                        ? "error"
                                                        : "warning"
                                        }

                                        size="small"
                                    />

                                </TableCell>

                            </TableRow>

                        ))}

                        {recentTrades.length === 0 && (

                            <TableRow>

                                <TableCell
                                    colSpan={6}
                                    align="center"
                                >
                                    No trades available.
                                </TableCell>

                            </TableRow>

                        )}

                    </TableBody>

                </Table>

            </TableContainer>

        </Box>
    );
}

export default Dashboard;