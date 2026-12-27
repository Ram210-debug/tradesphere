import { useEffect } from "react";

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
  createTheme,
  Alert,
  LinearProgress
} from "@mui/material";

import ShowChartIcon from "@mui/icons-material/ShowChart";

import {
  useAppDispatch,
  useAppSelector
} from "./store/hooks";

import { fetchTrades } from "./store/tradeSlice";

import Dashboard from "./pages/Dashboard";
import TradeOrder from "./components/TradeOrder";
import Settlement from "./pages/Settlement";
import Portfolio from "./pages/Portfolio";
import CashLedger from "./pages/CashLedger";


// APPLICATION THEME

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

  // Redux dispatch
  const dispatch = useAppDispatch();

  // Retrieve backend loading and error state
  const {
    loading,
    error,
    loaded
  } = useAppSelector(
    (state) => state.trade
  );


  // Fetch backend trade records when application loads
  useEffect(() => {

    dispatch(fetchTrades());

  }, [dispatch]);


  return (

    <ThemeProvider theme={theme}>

      <CssBaseline />

      <BrowserRouter>

        {/* NAVIGATION BAR */}

        <AppBar position="static">

          <Toolbar
            sx={{
              gap: 2,
              flexWrap: "wrap"
            }}
          >

            <ShowChartIcon />

            <Typography
              variant="h5"
              sx={{ flexGrow: 1 }}
            >
              TradeSphere
            </Typography>


            {/* DASHBOARD */}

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


            {/* TRADE ORDERS */}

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


            {/* SETTLEMENTS */}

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


            {/* PORTFOLIO */}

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


            {/* CASH LEDGER */}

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

          </Toolbar>

        </AppBar>


        {/* MAIN APPLICATION CONTENT */}

        <Container maxWidth="xl">

          <Box sx={{ my: 4 }}>


            {/* LOADING INDICATOR */}

            {loading && (

              <LinearProgress sx={{ mb: 3 }} />

            )}


            {/* BACKEND CONNECTION ERROR */}

            {!loaded && error && (

              <Alert

                severity="error"

                sx={{ mb: 3 }}

                action={

                  <Button
                    color="inherit"
                    size="small"
                    onClick={() =>
                      dispatch(fetchTrades())
                    }
                  >
                    Retry
                  </Button>

                }
              >

                {error}

              </Alert>

            )}


            {/* APPLICATION ROUTES */}

            <Routes>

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

              <Route
                path="/settlements"
                element={<Settlement />}
              />

              <Route
                path="/portfolio"
                element={<Portfolio />}
              />

              <Route
                path="/ledger"
                element={<CashLedger />}
              />

              <Route
                path="*"
                element={
                  <Navigate
                    to="/dashboard"
                    replace
                  />
                }
              />

            </Routes>

          </Box>

        </Container>

      </BrowserRouter>

    </ThemeProvider>
  );
}

export default App;