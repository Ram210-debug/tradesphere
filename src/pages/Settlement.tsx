import { useAppSelector } from "../store/hooks";
import { useAuth } from "../context/AuthContext";

import {
    Box,
    Typography,
    Card,
    CardContent,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    Button,
    Alert
} from "@mui/material";

import { Link } from "react-router-dom";

function Settlement() {

    const { hasRole } = useAuth();
    const isSettlementOfficer = hasRole("ROLE_SETTLEMENT_OFFICER");

    const trades = useAppSelector(
        (state) => state.trade.trades
    );

    const executedTrades = trades.filter(
        (trade) => trade.status === "EXECUTED"
    );

    const settledTrades = trades.filter(
        (trade) => trade.status === "SETTLED"
    );

    const settlementRecords = trades.filter(
        (trade) =>
            trade.status === "EXECUTED" ||
            trade.status === "SETTLED"
    );

    function formatDate(timestamp: string | null) {

        return timestamp
            ? new Date(timestamp).toLocaleString()
            : "-";
    }

    return (
        <Box>
            <Typography variant="h4" sx={{ mb: 3 }}>
                Settlement Management
            </Typography>

            {!isSettlementOfficer && (
                <Alert severity="info" sx={{ mb: 3 }}>
                    Settlement records are read-only for your role.
                    Only settlement officers can settle executed trades.
                </Alert>
            )}

            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)"
                    },
                    gap: 3,
                    mb: 4
                }}
            >
                <Card>
                    <CardContent>
                        <Typography color="text.secondary">
                            Awaiting Settlement
                        </Typography>
                        <Typography
                            variant="h3"
                            color="warning.main"
                        >
                            {executedTrades.length}
                        </Typography>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent>
                        <Typography color="text.secondary">
                            Completed Settlements
                        </Typography>
                        <Typography
                            variant="h3"
                            color="success.main"
                        >
                            {settledTrades.length}
                        </Typography>
                    </CardContent>
                </Card>
            </Box>

            <Button
                component={Link}
                to="/trades"
                variant="outlined"
                sx={{ mb: 3 }}
            >
                {isSettlementOfficer
                    ? "Manage Trade Settlement"
                    : "View Trade Orders"}
            </Button>

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Trade ID</TableCell>
                            <TableCell>Company</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Net Amount</TableCell>
                            <TableCell>Expected Settlement</TableCell>
                            <TableCell>Actual Settlement</TableCell>
                            <TableCell>Cash Debited At</TableCell>
                            <TableCell>Cash Credited At</TableCell>
                            <TableCell>Shares Debited At</TableCell>
                            <TableCell>Shares Credited At</TableCell>
                            <TableCell>Commission Debited At</TableCell>
                            <TableCell>Status</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {settlementRecords.map((trade) => (
                            <TableRow key={trade.tradeId}>
                                <TableCell>
                                    {trade.tradeId.slice(0, 8)}
                                </TableCell>
                                <TableCell>
                                    {trade.company}
                                </TableCell>
                                <TableCell>
                                    {trade.tradeType}
                                </TableCell>
                                <TableCell>
                                    ${trade.netAmount.toFixed(2)}
                                </TableCell>
                                <TableCell>
                                    {trade.settlementDate || "-"}
                                </TableCell>
                                <TableCell>
                                    {formatDate(trade.settledAt)}
                                </TableCell>
                                <TableCell>
                                    {formatDate(trade.cashDebitedAt)}
                                </TableCell>
                                <TableCell>
                                    {formatDate(trade.cashCreditedAt)}
                                </TableCell>
                                <TableCell>
                                    {formatDate(trade.sharesDebitedAt)}
                                </TableCell>
                                <TableCell>
                                    {formatDate(trade.sharesCreditedAt)}
                                </TableCell>
                                <TableCell>
                                    {formatDate(trade.commissionDebitedAt)}
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={trade.status}
                                        color={
                                            trade.status === "SETTLED"
                                                ? "success"
                                                : "warning"
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ))}

                        {settlementRecords.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={12}
                                    align="center"
                                >
                                    No settlement records available.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    );
}

export default Settlement;
