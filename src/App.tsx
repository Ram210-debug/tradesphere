import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate
} from "react-router-dom";

import { Provider } from "react-redux";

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
  LinearProgress,
  Chip
} from "@mui/material";

import ShowChartIcon from "@mui/icons-material/ShowChart";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";

import {
  useAppDispatch,
  useAppSelector
} from "./store/hooks";

import { createAppStore } from "./store/store";

import { fetchTrades } from "./store/tradeSlice";

import { useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import TradeOrder from "./components/TradeOrder";
import Settlement from "./pages/Settlement";
import Portfolio from "./pages/Portfolio";
import CashLedger from "./pages/CashLedger";

// Application theme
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

// Navigation button styles
const navButtonStyles = {

  color: "white",

  "&.active": {
    backgroundColor: "#334155"
  }
};

// Authenticated application layout
function AuthenticatedLayout() {

  const dispatch = useAppDispatch();

  const {
    session,
    logout,
    hasRole
  } = useAuth();

  const {
    loading,
    error,
    loaded
  } = useAppSelector(
    (state) => state.trade
  );

  // Fetch backend trades after authentication
  useEffect(() => {

    dispatch(fetchTrades());

  }, [dispatch]);

  // Display the user role
  const roleName = hasRole("ROLE_TRADER")

    ? "Trader"

    : hasRole("ROLE_SETTLEMENT_OFFICER")

      ? "Settlement Officer"

      : "User";

  return (

    <>

      {/* Navigation bar */}
      <AppBar position="static">

        <Toolbar
          sx={{
            gap: 2,
            flexWrap: "wrap",
            py: 1
          }}
        >

          <ShowChartIcon />

          <Typography
            variant="h5"
            sx={{
              flexGrow: 1,
              fontWeight: "bold"
            }}
          >
            TradeSphere
          </Typography>

          {/* Dashboard */}
          <Button
            component={NavLink}
            to="/dashboard"
            sx={navButtonStyles}
          >
            Dashboard
          </Button>

          {/* Trade Orders */}
          <Button
            component={NavLink}
            to="/trades"
            sx={navButtonStyles}
          >
            Trade Orders
          </Button>

          {/* Settlements */}
          <Button
            component={NavLink}
            to="/settlements"
            sx={navButtonStyles}
          >
            Settlements
          </Button>

          {/* Portfolio */}
          <Button
            component={NavLink}
            to="/portfolio"
            sx={navButtonStyles}
          >
            Portfolio
          </Button>

          {/* Cash Ledger */}
          <Button
            component={NavLink}
            to="/ledger"
            sx={navButtonStyles}
          >
            Cash Ledger
          </Button>

          {/* Authenticated user details */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              ml: 2
            }}
          >

            <AccountCircleIcon
              color="primary"
            />

            <Box>

              <Typography
                variant="body2"
                sx={{
                  fontWeight: "bold",
                  color: "white"
                }}
              >
                {session?.username}
              </Typography>

              <Chip
                label={roleName}
                size="small"
                color={
                  hasRole("ROLE_TRADER")

                    ? "primary"

                    : "success"
                }
              />

            </Box>

            {/* Logout button */}
            <Button
              variant="outlined"
              color="error"
              startIcon={<LogoutIcon />}
              onClick={logout}
              sx={{ ml: 1 }}
            >
              Logout
            </Button>

          </Box>

        </Toolbar>

      </AppBar>

      {/* Main application content */}
      <Container maxWidth="xl">

        <Box sx={{ my: 4 }}>

          {/* Loading indicator */}
          {loading && (

            <LinearProgress
              sx={{ mb: 3 }}
            />

          )}

          {/* API connection error */}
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

          {/* Protected application routes */}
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
              path="/login"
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

    </>
  );
}

// Create a separate Redux store for each login session
function AuthenticatedSession() {

  const [sessionStore] = useState(createAppStore);

  return (

    <Provider store={sessionStore}>

      <AuthenticatedLayout />

    </Provider>

  );
}

// Main application
function App() {

  const {
    session,
    isAuthenticated
  } = useAuth();

  return (

    <ThemeProvider theme={theme}>

      <CssBaseline />

      <BrowserRouter>

        {isAuthenticated && session ? (

          <AuthenticatedSession
            key={`${session.username}-${session.expiresAt}`}
          />

        ) : (

          <Routes>

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="*"
              element={
                <Navigate
                  to="/login"
                  replace
                />
              }
            />

          </Routes>

        )}

      </BrowserRouter>

    </ThemeProvider>
  );
}

export default App;