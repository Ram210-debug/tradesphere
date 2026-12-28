import { useState, useMemo } from "react";
import type { Trade } from "../types/Trade";
import { useAuth } from "../context/AuthContext";

import {
    Box,
    Typography,
    TextField,
    MenuItem,
    Button,
    Chip,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TablePagination,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Divider
} from "@mui/material";

interface TradeBlotterProps {

    trades: Trade[];

    actionsDisabled?: boolean;

    onExecute: (
        tradeId: string,
        executionTime: string
    ) => void;

    onSettle: (
        tradeId: string,
        settlementTime: string
    ) => void;
}

function TradeBlotter({
    trades,
    onExecute,
    onSettle,
    actionsDisabled = false
}: TradeBlotterProps) {

    const { hasRole } = useAuth();
    const isTrader = hasRole("ROLE_TRADER");
    const isSettlementOfficer = hasRole("ROLE_SETTLEMENT_OFFICER");

    // Execution and settlement state
    const [executionTime, setExecutionTime] = useState("");
    const [settlementTime, setSettlementTime] = useState("");

    // Search and filter state
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    // Pagination state
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(5);

    // Selected trade details
    const [selectedTradeId, setSelectedTradeId] =
        useState<string | null>(null);

    const selectedTrade = trades.find(
        (trade) => trade.tradeId === selectedTradeId
    );

    // Format transaction timestamps
    function formatDate(timestamp: string | null) {

        return timestamp
            ? new Date(timestamp).toLocaleString()
            : "-";
    }

    // Search and filter trade records
    const filteredTrades = useMemo(() => {

        const searchValue = search.trim().toLowerCase();

        return trades.filter((trade) => {

            const matchesSearch =
                trade.company.toLowerCase().includes(searchValue) ||
                trade.tradeId.toLowerCase().includes(searchValue);

            const matchesStatus =
                statusFilter === "ALL" ||
                trade.status === statusFilter;

            return matchesSearch && matchesStatus;

        }).reverse();

    }, [trades, search, statusFilter]);

    // Calculate current page records
    const currentPage = Math.min(
        page,
        Math.max(
            0,
            Math.ceil(filteredTrades.length / rowsPerPage) - 1
        )
    );

    const paginatedTrades = filteredTrades.slice(

        currentPage * rowsPerPage,

        currentPage * rowsPerPage + rowsPerPage
    );

    return (

        <Box>

            <Typography variant="h5" sx={{ mb: 3 }}>
                Trade Blotter
            </Typography>

            {/* EXECUTION AND SETTLEMENT INPUTS */}

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, 1fr)"
                    },

                    gap: 2,
                    mb: 3
                }}
            >

                {isTrader && (
                    <TextField
                        label="Simulated Execution Date & Time"
                        type="datetime-local"
                        value={executionTime}
                        onChange={(e) =>
                            setExecutionTime(e.target.value)
                        }
                        slotProps={{
                            inputLabel: { shrink: true }
                        }}
                    />
                )}

                {isSettlementOfficer && (
                    <TextField
                        label="Simulated Settlement Date & Time"
                        type="datetime-local"
                        value={settlementTime}
                        onChange={(e) =>
                            setSettlementTime(e.target.value)
                        }
                        slotProps={{
                            inputLabel: { shrink: true }
                        }}
                    />
                )}

            </Box>


            {/* SEARCH AND FILTER */}

            <Box
                sx={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 2,
                    mb: 3
                }}
            >

                <TextField
                    label="Search Company or Trade ID"
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(0);
                    }}
                    size="small"
                    sx={{ flexGrow: 1 }}
                />

                <TextField
                    select
                    label="Trade Status"
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPage(0);
                    }}
                    size="small"
                    sx={{ minWidth: 180 }}
                >

                    <MenuItem value="ALL">All Statuses</MenuItem>
                    <MenuItem value="PENDING">Pending</MenuItem>
                    <MenuItem value="EXECUTED">Executed</MenuItem>
                    <MenuItem value="SETTLED">Settled</MenuItem>
                    <MenuItem value="FAILED">Failed</MenuItem>

                </TextField>

            </Box>


            {/* TRADE TABLE */}

            <TableContainer component={Paper}>

                <Table>

                    <TableHead>

                        <TableRow>

                            <TableCell>Trade ID</TableCell>
                            <TableCell>Company</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Quantity</TableCell>
                            <TableCell>Price</TableCell>
                            <TableCell>Commission</TableCell>
                            <TableCell>Net Amount</TableCell>
                            <TableCell>Settlement Date</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Action</TableCell>

                        </TableRow>

                    </TableHead>

                    <TableBody>

                        {paginatedTrades.map((trade) => (

                            <TableRow
                                key={trade.tradeId}
                                hover
                            >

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
                                    ${trade.price.toFixed(2)}
                                </TableCell>

                                <TableCell>
                                    ${trade.commission.toFixed(2)}
                                </TableCell>

                                <TableCell>
                                    ${trade.netAmount.toFixed(2)}
                                </TableCell>

                                <TableCell>
                                    {trade.settlementDate || "-"}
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

                                <TableCell>

                                    <Box
                                        sx={{
                                            display: "flex",
                                            gap: 1
                                        }}
                                    >

                                        {isTrader && trade.status === "PENDING" && (

                                            <Button
                                                variant="contained"
                                                size="small"
                                                disabled={actionsDisabled || !executionTime}
                                                onClick={() =>
                                                    onExecute(
                                                        trade.tradeId,
                                                        executionTime
                                                    )
                                                }
                                            >
                                                Execute
                                            </Button>

                                        )}

                                        {isSettlementOfficer && trade.status === "EXECUTED" && (

                                            <Button
                                                variant="contained"
                                                color="success"
                                                size="small"
                                                disabled={actionsDisabled || !settlementTime}
                                                onClick={() =>
                                                    onSettle(
                                                        trade.tradeId,
                                                        settlementTime
                                                    )
                                                }
                                            >
                                                Settle
                                            </Button>

                                        )}

                                        <Button
                                            variant="outlined"
                                            size="small"
                                            onClick={() =>
                                                setSelectedTradeId(
                                                    trade.tradeId
                                                )
                                            }
                                        >
                                            Details
                                        </Button>

                                    </Box>

                                </TableCell>

                            </TableRow>

                        ))}

                        {filteredTrades.length === 0 && (

                            <TableRow>

                                <TableCell
                                    colSpan={10}
                                    align="center"
                                >
                                    No matching trades found.
                                </TableCell>

                            </TableRow>

                        )}

                    </TableBody>

                </Table>

            </TableContainer>


            {/* PAGINATION */}

            <TablePagination

                component="div"

                count={filteredTrades.length}

                page={currentPage}

                rowsPerPage={rowsPerPage}

                rowsPerPageOptions={[5, 10, 20]}

                onPageChange={(_, newPage) =>
                    setPage(newPage)
                }

                onRowsPerPageChange={(e) => {

                    setRowsPerPage(Number(e.target.value));
                    setPage(0);
                }}

            />


            {/* TRADE DETAILS POPUP */}

            <Dialog
                open={selectedTradeId !== null}
                onClose={() => setSelectedTradeId(null)}
                maxWidth="sm"
                fullWidth
            >

                <DialogTitle>
                    Trade Details
                </DialogTitle>

                <DialogContent>

                    {selectedTrade && (

                        <Box>

                            <Typography>
                                Trade ID: {selectedTrade.tradeId}
                            </Typography>

                            <Typography>
                                Company: {selectedTrade.company}
                            </Typography>

                            <Typography>
                                Type: {selectedTrade.tradeType}
                            </Typography>

                            <Typography>
                                Quantity: {selectedTrade.quantity}
                            </Typography>

                            <Typography>
                                Status: {selectedTrade.status}
                            </Typography>

                            <Divider sx={{ my: 2 }} />

                            <Typography variant="h6">
                                Transaction Information
                            </Typography>

                            <Typography>
                                Trade Amount:
                                ${selectedTrade.tradeAmount.toFixed(2)}
                            </Typography>

                            <Typography>
                                Commission:
                                ${selectedTrade.commission.toFixed(2)}
                            </Typography>

                            <Typography>
                                Net Amount:
                                ${selectedTrade.netAmount.toFixed(2)}
                            </Typography>

                            <Divider sx={{ my: 2 }} />

                            <Typography variant="h6">
                                Transaction Timeline
                            </Typography>

                            <p>
                                Order Placed:
                                {" "}{formatDate(
                                    selectedTrade.orderPlacedAt
                                )}
                            </p>

                            <p>
                                Executed At:
                                {" "}{formatDate(
                                    selectedTrade.executedAt
                                )}
                            </p>

                            <p>
                                Expected Settlement Date:
                                {" "}{selectedTrade.settlementDate || "-"}
                            </p>

                            <p>
                                Cash Debited At:
                                {" "}{formatDate(
                                    selectedTrade.cashDebitedAt
                                )}
                            </p>

                            <p>
                                Cash Credited At:
                                {" "}{formatDate(
                                    selectedTrade.cashCreditedAt
                                )}
                            </p>

                            <p>
                                Shares Debited At:
                                {" "}{formatDate(
                                    selectedTrade.sharesDebitedAt
                                )}
                            </p>

                            <p>
                                Shares Credited At:
                                {" "}{formatDate(
                                    selectedTrade.sharesCreditedAt
                                )}
                            </p>

                            <p>
                                Commission Debited At:
                                {" "}{formatDate(
                                    selectedTrade.commissionDebitedAt
                                )}
                            </p>

                            <p>
                                Settlement Completed At:
                                {" "}{formatDate(
                                    selectedTrade.settledAt
                                )}
                            </p>

                        </Box>

                    )}

                </DialogContent>

                <DialogActions>

                    <Button
                        onClick={() => setSelectedTradeId(null)}
                    >
                        Close
                    </Button>

                </DialogActions>

            </Dialog>

        </Box>
    );
}

export default TradeBlotter;
