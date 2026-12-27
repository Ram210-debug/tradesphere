import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate
} from "react-router-dom";

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  CssBaseline,
  ThemeProvider,
  createTheme
} from "@mui/material";
import Settlement from "./pages/Settlement";
import Portfolio from "./pages/Portfolio";
import CashLedger from "./pages/CashLedger";

import ShowChartIcon from "@mui/icons-material/ShowChart";

import TradeOrder from "./components/TradeOrder";
import Dashboard from "./pages/Dashboard";

const theme = createTheme({

  palette: {

    mode: "dark",

    primary: {
      main: "#60a5fa"
    },

    background: {
      default: "#101a2c",
      paper: "#1b2940"
    }
  },

  shape: {
    borderRadius: 10
  }
});

function App() {

  return (
    <ThemeProvider theme={theme}>

      <CssBaseline />

      <BrowserRouter>

        <AppBar position="static">

          <Toolbar sx={{ gap: 2, flexWrap: "wrap" }}>

            <ShowChartIcon />

            <Typography
              variant="h5"
              sx={{ flexGrow: 1 }}
            >
              TradeSphere
            </Typography>

            <Button
              component={NavLink}
              to="/dashboard"
              sx={{
                color: "white",
                "&.active": {
                  backgroundColor: "#334155"
                }
              }}
            >
              Dashboard
            </Button>

            <Button
              component={NavLink}
              to="/trades"
              sx={{
                color: "white",
                "&.active": {
                  backgroundColor: "#334155"
                }
              }}
            >
              Trade Orders
            </Button>
            <Button
              component={NavLink}
              to="/settlements"
              sx={{
                color: "white",
                "&.active": {
                  backgroundColor: "#334155"
                }
              }}
            >
              Settlements
            </Button>

          </Toolbar>
          <Button
            component={NavLink}
            to="/portfolio"
            sx={{
              color: "white",
              "&.active": {
                backgroundColor: "#334155"
              }
            }}
          >
            Portfolio
          </Button>

          <Button
            component={NavLink}
            to="/ledger"
            sx={{
              color: "white",
              "&.active": {
                backgroundColor: "#334155"
              }
            }}
          >
            Cash Ledger
          </Button>
        </AppBar>

        <Container maxWidth="xl">

          <Box sx={{ my: 4 }}>

            <Routes>
              <Route
                path="/portfolio"
                element={<Portfolio />}
              />

              <Route
                path="/ledger"
                element={<CashLedger />}
              />
              <Route
                path="/settlements"
                element={<Settlement />}
              />

              <Route
                path="/"
                element={
                  <Navigate
                    to="/dashboard"
                    replace
                  />
                }
              />

              <Route
                path="/dashboard"
                element={<Dashboard />}
              />

              <Route
                path="/trades"
                element={<TradeOrder />}
              />

            </Routes>

          </Box>

        </Container>

      </BrowserRouter>

    </ThemeProvider>
  );
}

export default App;