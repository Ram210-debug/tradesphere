import { useState } from "react";
import type { FormEvent } from "react";

import {
    Box,
    Paper,
    Typography,
    TextField,
    Button,
    Alert,
    CircularProgress
} from "@mui/material";

import ShowChartIcon from "@mui/icons-material/ShowChart";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

import { useAuth } from "../context/AuthContext";

function Login() {

    const { login } = useAuth();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Form submission
    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {

        event.preventDefault();

        setError("");
        setLoading(true);

        try {

            await login(
                username.trim(),
                password
            );

        } catch (error) {

            setError(
                error instanceof Error

                    ? error.message

                    : "Login failed."
            );

        } finally {

            setLoading(false);
            setPassword("");
        }
    }

    return (

        <Box
            sx={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#101a2c",
                px: 2
            }}
        >

            <Box
                sx={{
                    width: "100%",
                    maxWidth: 450
                }}
            >

                {/* Application header */}
                <Box
                    sx={{
                        textAlign: "center",
                        mb: 4
                    }}
                >

                    <ShowChartIcon
                        sx={{
                            fontSize: 50,
                            color: "#60a5fa"
                        }}
                    />

                    <Typography
                        variant="h3"
                        sx={{
                            fontWeight: "bold",
                            color: "white"
                        }}
                    >
                        TradeSphere
                    </Typography>

                    <Typography
                        sx={{
                            mt: 1,
                            color: "#94a3b8"
                        }}
                    >
                        Equity Trade Execution &
                        Settlement Management
                    </Typography>

                </Box>

                {/* Login card */}
                <Paper
                    elevation={8}
                    sx={{
                        p: 4,
                        borderRadius: 3,
                        backgroundColor: "#1b2940"
                    }}
                >

                    <Box
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            mb: 3
                        }}
                    >

                        <LockOutlinedIcon color="primary" />

                        <Typography
                            variant="h5"
                            sx={{
                                color: "white"
                            }}
                        >
                            Sign In
                        </Typography>

                    </Box>

                    {/* Display login errors */}
                    {error && (

                        <Alert
                            severity="error"
                            sx={{ mb: 2 }}
                        >
                            {error}
                        </Alert>

                    )}

                    {/* Login form */}
                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                    >

                        <TextField
                            fullWidth
                            required
                            label="Username"
                            autoComplete="username"
                            value={username}
                            disabled={loading}
                            onChange={(event) =>
                                setUsername(event.target.value)
                            }
                            sx={{ mb: 3 }}
                        />

                        <TextField
                            fullWidth
                            required
                            type="password"
                            label="Password"
                            autoComplete="current-password"
                            value={password}
                            disabled={loading}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            sx={{ mb: 3 }}
                        />

                        <Button
                            fullWidth
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={loading}
                            sx={{
                                py: 1.5,
                                fontWeight: "bold"
                            }}
                        >

                            {loading ? (

                                <CircularProgress
                                    size={24}
                                    color="inherit"
                                />

                            ) : (

                                "Sign In"

                            )}

                        </Button>

                    </Box>

                    <Typography
                        variant="body2"
                        sx={{
                            textAlign: "center",
                            mt: 3,
                            color: "#94a3b8"
                        }}
                    >
                        Authorized users only
                    </Typography>

                </Paper>

                {/* Footer */}
                <Typography
                    variant="body2"
                    sx={{
                        textAlign: "center",
                        mt: 3,
                        color: "#64748b"
                    }}
                >
                    TradeSphere | Local trading simulation
                </Typography>

            </Box>

        </Box>
    );
}

export default Login;