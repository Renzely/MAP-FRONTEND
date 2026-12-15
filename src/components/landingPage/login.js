import * as React from "react";
import { Navigate } from "react-router-dom";
import {
  Container,
  TextField,
  Button,
  Typography,
  Box,
  Grid,
  Link,
  IconButton,
  InputAdornment,
  Paper,
  Fade,
  CircularProgress,
  AppBar,
  Toolbar,
  Dialog,
  DialogContent,
  Stepper,
  Step,
  StepLabel,
  Divider,
  Stack,
} from "@mui/material";
import CssBaseline from "@mui/material/CssBaseline";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import {
  Visibility,
  VisibilityOff,
  Login as LoginIcon,
  Close as CloseIcon,
  Email,
  VpnKey,
  LockReset,
  ArrowBack,
  Groups,
  Storefront,
  Insights,
  VerifiedUser,
  Phone,
} from "@mui/icons-material";
import axios from "axios";
import Swal from "sweetalert2";
import logoHD from "./nexus-logo-icon_1.svg";
import logoTOP from "./nexus-logo-icon-navy.svg";

const theme = createTheme({
  palette: {
    primary: { main: "#2e6385ff" },
    background: { default: "#f5f7fa" },
  },
  typography: {
    fontFamily: "'Inter', 'Poppins', sans-serif",
  },
});

const steps = ["Enter Email", "Verify OTP", "Reset Password"];

// ─── Simple, editable company info (replace the contact number with the real one) ───
const CONTACT_NUMBER = "(+63) 917 000 0000";
const COMPANY = "Marabou Evergreen Inc.";

const FEATURES = [
  {
    icon: <Groups />,
    title: "Employee Management",
    desc: "Centralized 201 records, status, and movement across every account.",
  },
  {
    icon: <Storefront />,
    title: "Outlet & Hub Coverage",
    desc: "Track deployments, assignments, and coverage in real time.",
  },
  {
    icon: <Insights />,
    title: "Workforce Analytics",
    desc: "At-a-glance dashboards for headcount, hiring, and attrition.",
  },
  {
    icon: <VerifiedUser />,
    title: "Secure Access",
    desc: "Role-based sign-in keeps sensitive HR data protected.",
  },
];

export default function Login() {
  // ── Modal visibility ──
  const [loginOpen, setLoginOpen] = React.useState(false);
  const [forgotOpen, setForgotOpen] = React.useState(false);

  // ── Login state ──
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  // ── Forgot-password state ──
  const [step, setStep] = React.useState("email");
  const [activeStep, setActiveStep] = React.useState(0);
  const [otpCode, setOtpCode] = React.useState("");
  const [verifyOtpCode, setVerifyOtpCode] = React.useState("");
  const [resetEmail, setResetEmail] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordError, setPasswordError] = React.useState("");
  const [confirmPasswordError, setConfirmPasswordError] = React.useState("");
  const [showResetPassword, setShowResetPassword] = React.useState(false);

  const handleClickShowPassword = () => setShowPassword((show) => !show);
  const handleMouseDownPassword = (event) => event.preventDefault();

  const isLoggedIn = localStorage.getItem("isLoggedIn") === "admin";
  if (isLoggedIn) {
    return <Navigate to="/view-dashboard" replace />;
  }

  const openLogin = () => {
    setForgotOpen(false);
    setLoginOpen(true);
  };

  const openForgot = () => {
    // reset the wizard each time it opens
    setStep("email");
    setActiveStep(0);
    setOtpCode("");
    setVerifyOtpCode("");
    setResetEmail("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setConfirmPasswordError("");
    setLoginOpen(false);
    setForgotOpen(true);
  };

  // ───────────────────────────── LOGIN ─────────────────────────────
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email && !password) {
      Swal.fire({
        title: "Missing Credentials",
        text: "Please enter your email address and password.",
        icon: "warning",
        confirmButtonColor: "#2e6385ff",
      });
      return;
    }
    if (!email) {
      Swal.fire({
        title: "Email Required",
        text: "Please enter your email address.",
        icon: "warning",
        confirmButtonColor: "#2e6385ff",
      });
      return;
    }
    if (!password) {
      Swal.fire({
        title: "Password Required",
        text: "Please enter your password.",
        icon: "warning",
        confirmButtonColor: "#2e6385ff",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        "https://api-map.bmphrc.com/login-admin",
        {
          emailAddress: email,
          password: password,
        },
      );

      Swal.fire({
        title: "Login Success!",
        text: "Welcome back!",
        icon: "success",
        confirmButtonColor: "#2e6385ff",
        timer: 1500,
        showConfirmButton: false,
      }).then(() => {
        const fullName = `${response.data.data.firstName} ${response.data.data.lastName}`;
        localStorage.setItem("isLoggedIn", "admin");
        localStorage.setItem("adminFullName", fullName);
        localStorage.setItem("roleAccount", response.data.data.roleAccount);
        localStorage.setItem("outlet", response.data.data.outlet);
        localStorage.setItem("adminEmail", response.data.data.emailAddress);
        window.location.href = "/view-dashboard";
      });
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message || "Something went wrong.";

      let title = "Login Failed";
      if (status === 401) title = "Incorrect Password";
      else if (status === 404) title = "Email Not Found";
      else if (status === 400) title = "Missing Information";

      Swal.fire({
        title,
        text: message,
        icon: "error",
        confirmButtonColor: "#d32f2f",
      });
    } finally {
      setLoading(false);
    }
  };

  // ──────────────────────── FORGOT PASSWORD ────────────────────────
  const handleSubmitEmail = async (event) => {
    event.preventDefault();
    const emailAddress = event.currentTarget.email.value;

    if (!emailAddress) {
      Swal.fire({
        title: "Unable to Proceed",
        text: "Please input your email",
        icon: "warning",
        confirmButtonColor: "#2e6385ff",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "https://api-map.bmphrc.com/send-otp-forgotpassword",
        { emailAddress: emailAddress },
      );
      const res = response.data;
      if (res.status === 200) {
        setVerifyOtpCode(res.code);
        setResetEmail(res.emailAddress);
        setStep("otp");
        setActiveStep(1);
        Swal.fire({
          title: "OTP Sent!",
          text: "Please check your email for the verification code",
          icon: "success",
          confirmButtonColor: "#2e6385ff",
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          title: "Error!",
          text: res.data,
          icon: "error",
          confirmButtonColor: "#d32f2f",
        });
      }
    } catch (error) {
      Swal.fire({
        title: "Error!",
        text: "Something went wrong",
        icon: "error",
        confirmButtonColor: "#d32f2f",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitOtp = (event) => {
    event.preventDefault();
    if (otpCode === verifyOtpCode) {
      setStep("reset");
      setActiveStep(2);
    } else {
      Swal.fire({
        title: "Invalid OTP",
        text: "The code you entered does not match",
        icon: "error",
        confirmButtonColor: "#d32f2f",
      });
    }
  };

  const handleSubmitResetPassword = async (event) => {
    event.preventDefault();

    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      return;
    }

    setLoading(true);
    const body = { emailAddress: resetEmail, password: newPassword };

    try {
      const response = await axios.put(
        "https://api-map.bmphrc.com/forgot-password-reset",
        body,
      );
      const res = response.data;
      if (res.status === 200) {
        Swal.fire({
          title: "Password Reset Successful!",
          text: "You can now login with your new password",
          icon: "success",
          confirmButtonColor: "#2e6385ff",
        }).then(() => {
          setForgotOpen(false);
          openLogin();
        });
      } else {
        Swal.fire({
          title: "Error!",
          text: res.data,
          icon: "error",
          confirmButtonColor: "#d32f2f",
        });
      }
    } catch (error) {
      Swal.fire({
        title: "Error!",
        text: "Something went wrong",
        icon: "error",
        confirmButtonColor: "#d32f2f",
      });
    } finally {
      setLoading(false);
    }
  };

  // Shared rounded-input style
  const roundedInput = {
    "& .MuiOutlinedInput-root": {
      borderRadius: "12px",
      "&:hover fieldset": { borderColor: "#2e6385ff" },
    },
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#f5f7fa",
        }}
      >
        {/* ─────────────── TOPBAR ─────────────── */}
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            backgroundColor: "rgba(255,255,255,0.9)",
            backdropFilter: "blur(8px)",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <Toolbar sx={{ maxWidth: "1200px", width: "100%", mx: "auto" }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                flexGrow: 1,
              }}
            >
              <img
                src={logoTOP}
                alt="Nexus Desk"
                style={{ height: 38, width: "auto" }}
              />
              <Typography
                variant="h6"
                sx={{ fontWeight: 800, color: "#2e6385ff", letterSpacing: 0.3 }}
              >
                NEXUS DESK
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<LoginIcon />}
              onClick={openLogin}
              sx={{
                backgroundColor: "#2e6385ff",
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 600,
                px: 3,
                boxShadow: "0 4px 12px rgba(46,99,133,0.3)",
                "&:hover": { backgroundColor: "#0c2e3fff" },
              }}
            >
              Login
            </Button>
          </Toolbar>
        </AppBar>

        {/* ─────────────── HERO ─────────────── */}
        <Box
          sx={{
            background: "linear-gradient(135deg, #2e6385ff 0%, #0c2e3fff 100%)",
            color: "white",
            position: "relative",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 75% 30%, rgba(255,255,255,0.12) 0%, transparent 55%)",
            },
          }}
        >
          <Container
            maxWidth="lg"
            sx={{ py: { xs: 8, md: 12 }, position: "relative" }}
          >
            <Grid container spacing={4} alignItems="center">
              <Grid item xs={12} md={7}>
                <Fade in timeout={700}>
                  <Box>
                    <Typography
                      variant="overline"
                      sx={{ letterSpacing: 2, opacity: 0.85, fontWeight: 600 }}
                    >
                      HUMAN RESOURCES INFORMATION SYSTEM
                    </Typography>
                    <Typography
                      variant="h2"
                      sx={{
                        fontWeight: 800,
                        lineHeight: 1.1,
                        mt: 1,
                        mb: 2,
                        fontSize: { xs: "2.4rem", md: "3.4rem" },
                      }}
                    >
                      Nexus&nbsp;Desk
                    </Typography>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 400,
                        opacity: 0.92,
                        maxWidth: 560,
                        mb: 4,
                        lineHeight: 1.6,
                      }}
                    >
                      Nexus Desk is the centralized Human Resources Information
                      System of {COMPANY} — managing employee records, client
                      accounts, outlet and hub deployments, and workforce
                      analytics across the entire organization, all in one
                      secure place.
                    </Typography>
                    <Button
                      variant="contained"
                      size="large"
                      startIcon={<LoginIcon />}
                      onClick={openLogin}
                      sx={{
                        backgroundColor: "white",
                        color: "#0c2e3fff",
                        borderRadius: "12px",
                        textTransform: "none",
                        fontWeight: 700,
                        px: 4,
                        py: 1.4,
                        "&:hover": {
                          backgroundColor: "#e8eef2",
                          transform: "translateY(-2px)",
                        },
                        transition: "all 0.3s ease",
                      }}
                    >
                      Login to your account
                    </Button>
                  </Box>
                </Fade>
              </Grid>
              <Grid item xs={12} md={5}>
                <Box
                  sx={{
                    display: { xs: "none", md: "flex" },
                    justifyContent: "center",
                  }}
                >
                  <Box
                    sx={{
                      width: 300,
                      height: 300,
                      borderRadius: "50%",
                      backgroundColor: "rgba(255,255,255,0.08)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid rgba(255,255,255,0.15)",
                    }}
                  >
                    <img
                      src={logoHD}
                      alt="Nexus Desk"
                      style={{ width: "62%", height: "auto", opacity: 0.95 }}
                    />
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </Container>
        </Box>

        {/* ─────────────── FEATURES ─────────────── */}
        <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 }, flexGrow: 1 }}>
          <Typography
            variant="h4"
            sx={{
              textAlign: "center",
              fontWeight: 700,
              color: "#1e293b",
              mb: 1,
            }}
          >
            Everything your HR team needs
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: "center", color: "#64748b", mb: 6 }}
          >
            One workspace for your entire workforce.
          </Typography>
          <Grid container spacing={3}>
            {FEATURES.map((f) => (
              <Grid item xs={12} sm={6} md={3} key={f.title}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    height: "100%",
                    borderRadius: "16px",
                    border: "1px solid #e2e8f0",
                    transition: "box-shadow 0.2s ease, transform 0.2s ease",
                    "&:hover": {
                      boxShadow: "0 10px 24px rgba(15,23,42,0.08)",
                      transform: "translateY(-3px)",
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: "14px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background:
                        "linear-gradient(135deg, #2e6385ff 0%, #0c2e3fff 100%)",
                      color: "white",
                      mb: 2,
                    }}
                  >
                    {f.icon}
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: "#1e293b", mb: 0.5 }}
                  >
                    {f.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#64748b" }}>
                    {f.desc}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>

        {/* ─────────────── FOOTER ─────────────── */}
        <Box
          component="footer"
          sx={{
            background: "linear-gradient(135deg, #0c2e3fff 0%, #2e6385ff 100%)",
            color: "white",
            mt: "auto",
          }}
        >
          <Container maxWidth="lg" sx={{ py: 5 }}>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={5}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    mb: 1,
                  }}
                >
                  <img
                    src={logoHD}
                    alt="Nexus Desk"
                    style={{ height: 32, width: "auto" }}
                  />
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    NEXUS DESK
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  HR Information System for {COMPANY}
                </Typography>
              </Grid>
              <Grid item xs={12} md={7}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  sx={{
                    justifyContent: { md: "flex-end" },
                    alignItems: "center",
                  }}
                >
                  {/* <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Phone sx={{ fontSize: 18, opacity: 0.9 }} />
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      {CONTACT_NUMBER}
                    </Typography>
                  </Box> */}
                </Stack>
              </Grid>
            </Grid>
            <Divider sx={{ my: 3, borderColor: "rgba(255,255,255,0.2)" }} />
            <Typography
              variant="body2"
              sx={{ textAlign: "center", opacity: 0.8 }}
            >
              © {new Date().getFullYear()} {COMPANY} · Nexus Desk is a trademark
              owned by {COMPANY}. All rights reserved.
            </Typography>
          </Container>
        </Box>
      </Box>

      {/* ═══════════════════ LOGIN MODAL ═══════════════════ */}
      <Dialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "20px", overflow: "hidden" } }}
      >
        {/* Modal header */}
        <Box
          sx={{
            background: "linear-gradient(135deg, #2e6385ff 0%, #0c2e3fff 100%)",
            color: "white",
            p: 3,
            position: "relative",
            textAlign: "center",
          }}
        >
          <IconButton
            onClick={() => setLoginOpen(false)}
            sx={{ position: "absolute", top: 8, right: 8, color: "white" }}
          >
            <CloseIcon />
          </IconButton>
          <img
            src={logoHD}
            alt="Nexus Desk"
            style={{ height: 44, width: "auto" }}
          />
          <Typography variant="h5" sx={{ fontWeight: 700, mt: 1 }}>
            Welcome back
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Sign in to Nexus Desk
          </Typography>
        </Box>

        <DialogContent sx={{ p: 4 }}>
          <Box component="form" noValidate onSubmit={handleSubmit}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="login-email"
              label="Email Address"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={roundedInput}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              sx={roundedInput}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleClickShowPassword}
                      onMouseDown={handleMouseDownPassword}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <LoginIcon />
                )
              }
              sx={{
                mt: 3,
                mb: 1,
                py: 1.5,
                backgroundColor: "#2e6385ff",
                borderRadius: "12px",
                fontWeight: 600,
                fontSize: "16px",
                textTransform: "none",
                boxShadow: "0 4px 12px rgba(46, 99, 133, 0.3)",
                "&:hover": { backgroundColor: "#0c2e3fff" },
                "&:disabled": { backgroundColor: "#ccc" },
              }}
            >
              {loading ? "Logging in..." : "Login"}
            </Button>
            <Box sx={{ textAlign: "center", mt: 1 }}>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={openForgot}
                sx={{
                  color: "#2e6385ff",
                  textDecoration: "none",
                  fontWeight: 600,
                  "&:hover": {
                    textDecoration: "underline",
                    color: "#0c2e3fff",
                  },
                }}
              >
                Forgot password?
              </Link>
            </Box>
          </Box>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════ FORGOT PASSWORD MODAL ═══════════════════ */}
      <Dialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "20px", overflow: "hidden" } }}
      >
        <Box
          sx={{
            background: "linear-gradient(135deg, #2e6385ff 0%, #0c2e3fff 100%)",
            color: "white",
            p: 3,
            position: "relative",
            textAlign: "center",
          }}
        >
          <IconButton
            onClick={() => setForgotOpen(false)}
            sx={{ position: "absolute", top: 8, right: 8, color: "white" }}
          >
            <CloseIcon />
          </IconButton>
          <LockReset sx={{ fontSize: 44 }} />
          <Typography variant="h5" sx={{ fontWeight: 700, mt: 0.5 }}>
            Password Recovery
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            Reset your password in 3 easy steps
          </Typography>
        </Box>

        <DialogContent sx={{ p: 4 }}>
          <Box sx={{ mb: 3 }}>
            <Stepper activeStep={activeStep} alternativeLabel>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>

          {/* Step 1: Email */}
          {step === "email" && (
            <Fade in timeout={500}>
              <Box component="form" onSubmit={handleSubmitEmail}>
                <Box sx={{ textAlign: "center", mb: 3 }}>
                  <Email sx={{ fontSize: 54, color: "#2e6385ff", mb: 1 }} />
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: "#2e6385ff" }}
                  >
                    Forgot Password?
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#666" }}>
                    Enter your email address and we'll send you a verification
                    code
                  </Typography>
                </Box>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="email"
                  label="Email Address"
                  name="email"
                  autoFocus
                  sx={roundedInput}
                />
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={loading}
                  startIcon={
                    loading && <CircularProgress size={20} color="inherit" />
                  }
                  sx={{
                    mt: 3,
                    py: 1.5,
                    backgroundColor: "#2e6385ff",
                    borderRadius: "12px",
                    fontWeight: 600,
                    fontSize: "16px",
                    textTransform: "none",
                    boxShadow: "0 4px 12px rgba(46, 99, 133, 0.3)",
                    "&:hover": { backgroundColor: "#0c2e3fff" },
                    "&:disabled": { backgroundColor: "#ccc" },
                  }}
                >
                  {loading ? "Sending..." : "Send Verification Code"}
                </Button>
              </Box>
            </Fade>
          )}

          {/* Step 2: OTP */}
          {step === "otp" && (
            <Fade in timeout={500}>
              <Box component="form" onSubmit={handleSubmitOtp}>
                <Box sx={{ textAlign: "center", mb: 3 }}>
                  <VpnKey sx={{ fontSize: 54, color: "#2e6385ff", mb: 1 }} />
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: "#2e6385ff" }}
                  >
                    Enter Verification Code
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#666" }}>
                    We've sent a code to {resetEmail}
                  </Typography>
                </Box>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="Enter OTP Code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  inputProps={{
                    maxLength: 4,
                    style: {
                      textAlign: "center",
                      fontSize: "24px",
                      letterSpacing: "8px",
                    },
                  }}
                  sx={roundedInput}
                />
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  sx={{
                    mt: 3,
                    py: 1.5,
                    backgroundColor: "#2e6385ff",
                    borderRadius: "12px",
                    fontWeight: 600,
                    fontSize: "16px",
                    textTransform: "none",
                    boxShadow: "0 4px 12px rgba(46, 99, 133, 0.3)",
                    "&:hover": { backgroundColor: "#0c2e3fff" },
                  }}
                >
                  Verify Code
                </Button>
                <Box sx={{ textAlign: "center", mt: 2 }}>
                  <Button
                    startIcon={<ArrowBack />}
                    onClick={() => {
                      setStep("email");
                      setActiveStep(0);
                    }}
                    sx={{
                      color: "#666",
                      textTransform: "none",
                      fontWeight: 600,
                    }}
                  >
                    Back
                  </Button>
                </Box>
              </Box>
            </Fade>
          )}

          {/* Step 3: Reset Password */}
          {step === "reset" && (
            <Fade in timeout={500}>
              <Box component="form" onSubmit={handleSubmitResetPassword}>
                <Box sx={{ textAlign: "center", mb: 3 }}>
                  <LockReset sx={{ fontSize: 54, color: "#2e6385ff", mb: 1 }} />
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: "#2e6385ff" }}
                  >
                    Create New Password
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#666" }}>
                    Your new password must be different from previous passwords
                  </Typography>
                </Box>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="New Password"
                  type={showResetPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError("");
                  }}
                  error={!!passwordError}
                  helperText={passwordError}
                  sx={roundedInput}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowResetPassword((s) => !s)}
                          onMouseDown={handleMouseDownPassword}
                          edge="end"
                        >
                          {showResetPassword ? (
                            <VisibilityOff />
                          ) : (
                            <Visibility />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  label="Confirm New Password"
                  type={showResetPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setConfirmPasswordError("");
                  }}
                  error={!!confirmPasswordError}
                  helperText={confirmPasswordError}
                  sx={roundedInput}
                />
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={loading}
                  startIcon={
                    loading && <CircularProgress size={20} color="inherit" />
                  }
                  sx={{
                    mt: 3,
                    py: 1.5,
                    backgroundColor: "#2e6385ff",
                    borderRadius: "12px",
                    fontWeight: 600,
                    fontSize: "16px",
                    textTransform: "none",
                    boxShadow: "0 4px 12px rgba(46, 99, 133, 0.3)",
                    "&:hover": { backgroundColor: "#0c2e3fff" },
                    "&:disabled": { backgroundColor: "#ccc" },
                  }}
                >
                  {loading ? "Resetting..." : "Reset Password"}
                </Button>
              </Box>
            </Fade>
          )}
        </DialogContent>
      </Dialog>
    </ThemeProvider>
  );
}
