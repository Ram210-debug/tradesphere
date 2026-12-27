import { useAppSelector } from "../store/hooks";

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
    TableRow
} from "@mui/material";

function Portfolio() {

    // Retrieve trades from Redux
    const trades = useAppSelector(
        (state) => state.trade.trades
    );

    // Get unique company names
    const companies = Array.from(
        new Set([
            "fiserv",
            ...trades.map(
                (trade) => trade.company.trim().toLowerCase()
            )
        ])
    );

    // Calculate holdings for each company
    const portfolio = companies.map((company) => {

        const companyTrades = trades.filter(
            (trade) =>
                trade.company.trim().toLowerCase() === company
        );

        const initialShares = company === "fiserv" ? 150 : 0;

        const settledBuyShares = companyTrades
            .filter((trade) =>
                trade.tradeType === "BUY" &&
                trade.status === "SETTLED"
            )
            .reduce(
                (total, trade) => total + trade.quantity,
                0
            );

        const settledSellShares = companyTrades
            .filter((trade) =>
                trade.tradeType === "SELL" &&
                trade.status === "SETTLED"
            )
            .reduce(
                (total, trade) => total + trade.quantity,
                0
            );

        const reservedShares = companyTrades
            .filter((trade) =>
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

        const pendingBuyShares = companyTrades
            .filter((trade) =>
                trade.tradeType === "BUY" &&
                (
                    trade.status === "PENDING" ||
                    trade.status === "EXECUTED"
                )
            )
            .reduce(
                (total, trade) => total + trade.quantity,
                0
            );

        const settledShares =
            initialShares +
            settledBuyShares -
            settledSellShares;

        return {

            company: company,

            settledShares: settledShares,

            reservedShares: reservedShares,

            pendingBuyShares: pendingBuyShares,

            availableShares:
                settledShares - reservedShares
        };
    });

    const totalShares = portfolio.reduce(
        (total, item) => total + item.settledShares,
        0
    );

    const companiesHeld = portfolio.filter(
        (item) => item.settledShares > 0
    ).length;

    return (

        <Box>

            <Typography variant="h4" sx={{ mb: 3 }}>
                Portfolio Management
            </Typography>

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
                            Companies Held
                        </Typography>

                        <Typography variant="h3">
                            {companiesHeld}
                        </Typography>

                    </CardContent>
                </Card>

                <Card>
                    <CardContent>

                        <Typography color="text.secondary">
                            Total Settled Shares
                        </Typography>

                        <Typography
                            variant="h3"
                            color="success.main"
                        >
                            {totalShares}
                        </Typography>

                    </CardContent>
                </Card>

            </Box>

            <TableContainer component={Paper}>

                <Table>

                    <TableHead>

                        <TableRow>
                            <TableCell>Company</TableCell>
                            <TableCell>Settled Shares</TableCell>
                            <TableCell>Pending Buy Shares</TableCell>
                            <TableCell>Reserved Shares</TableCell>
                            <TableCell>Available Shares</TableCell>
                        </TableRow>

                    </TableHead>

                    <TableBody>

                        {portfolio.map((item) => (

                            <TableRow key={item.company}>

                                <TableCell>
                                    {item.company.toUpperCase()}
                                </TableCell>

                                <TableCell>
                                    {item.settledShares}
                                </TableCell>

                                <TableCell>
                                    {item.pendingBuyShares}
                                </TableCell>

                                <TableCell>
                                    {item.reservedShares}
                                </TableCell>

                                <TableCell
                                    sx={{ color: "success.main" }}
                                >
                                    {item.availableShares}
                                </TableCell>

                            </TableRow>

                        ))}

                    </TableBody>

                </Table>

            </TableContainer>

        </Box>
    );
}

export default Portfolio;