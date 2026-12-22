import React, { useEffect, useState } from "react";
import { DataGrid } from "@mui/x-data-grid";
import axios from "axios";
import {
  Box,
  Typography,
  Button,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Autocomplete,
  Chip,
  Paper,
  IconButton,
  Tooltip,
  Card,
  CardContent,
  Grid,
  Avatar,
  FormHelperText,
  Alert,
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import SearchIcon from "@mui/icons-material/Search";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import LockIcon from "@mui/icons-material/Lock";
import PersonIcon from "@mui/icons-material/Person";

import Topbar from "../../topbar/Topbar";
import Sidebar from "../../sidebar/Sidebar";
import EFClogo from "../../Images/Bmpower_Logo/BMP - EFC.jpg";
// Single source of truth for the outlet list — reuse the EFC outlet page's data
// instead of duplicating the ~9,800-line array. Adjust the path if your EFC
// outlet page file is named differently.
import { OUTLET_DATA } from "./Outletlist";

const API = "https://api-map.bmphrc.com";

// EFC positions that count as a coordinator for this page.
const COORDINATOR_POSITIONS = ["Tactical Coordinator", "Account Coordinator"];

// Fixed payroll-account options for a coordinator roving package.
const PAYROLL_ACCOUNTS = ["BALANCE", "GENTRADE", "PUREGOLD", "ROBINSONS"];

// Runtime outlet list = base OUTLET_DATA + any outlet slots ("- 2" / "- 3").
let RUNTIME_OUTLETS = [...OUTLET_DATA];
function mergeSlots(slots) {
  const extra = Array.isArray(slots) ? slots : [];
  RUNTIME_OUTLETS = [...OUTLET_DATA, ...extra];
  return RUNTIME_OUTLETS;
}

export default function CoordinatorRoving() {
  const [packages, setPackages] = useState([]);
  const [coordinators, setCoordinators] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // filters
  const [filterRegion, setFilterRegion] = useState("ALL");
  const [filterPayroll, setFilterPayroll] = useState("ALL");
  const [searchText, setSearchText] = useState("");

  // modal
  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState(null); // null = creating
  const [formCoordinator, setFormCoordinator] = useState(null); // coordinator object
  const [formOutlets, setFormOutlets] = useState([]); // array of outlet objects
  const [formPayroll, setFormPayroll] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // delete
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [snack, setSnack] = useState({ open: false, msg: "", sev: "success" });
  const notify = (msg, sev = "success") => setSnack({ open: true, msg, sev });

  // ── Permissions ──────────────────────────────────────────────────────────
  const role = localStorage.getItem("roleAccount");
  const canEdit = ["ACCOUNT SUPERVISOR", "MIS", "OPERATION ENCODER"].includes(
    role,
  );

  // ── Sidebar sync ───────────────────────────────────────────────────────────
  useEffect(() => {
    const check = () =>
      setSidebarOpen(localStorage.getItem("sidebarOpen") === "true");
    check();
    window.addEventListener("storage", check);
    const iv = setInterval(check, 400);
    return () => {
      window.removeEventListener("storage", check);
      clearInterval(iv);
    };
  }, []);

  // ── Data loading ───────────────────────────────────────────────────────────
  const fetchSlots = async () => {
    try {
      const slotRes = await axios.get(`${API}/outlet-slots`);
      mergeSlots(slotRes.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch outlet slots:", err);
      mergeSlots([]);
    }
  };

  const fetchCoordinators = async () => {
    try {
      // Only EFC accounts, lite payload; keep the coordinator-role, active ones.
      const res = await axios.get(
        `${API}/get-merch-accounts?clientAssigned=ECOSSENTIAL FOODS CORP&lite=1`,
      );
      const list = (res.data || []).filter(
        (e) =>
          COORDINATOR_POSITIONS.includes(e.position) &&
          (e.status || "").toLowerCase() === "active",
      );
      setCoordinators(list);
    } catch (err) {
      console.error("Failed to fetch coordinators:", err);
      setCoordinators([]);
    }
  };

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/coordinator-roving`);
      setPackages(res.data?.data || []);
    } catch (err) {
      console.error("Failed to fetch coordinator roving packages:", err);
      setPackages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
    fetchCoordinators();
    fetchPackages();
  }, []);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const coordinatorLabel = (c) => {
    if (!c) return "";
    const name = `${c.lastName || ""}, ${c.firstName || ""}${
      c.suffix ? " " + c.suffix : ""
    }`.trim();
    return c.position ? `${name} — ${c.position}` : name;
  };

  const regionOptions = Array.from(
    new Set(
      RUNTIME_OUTLETS.map((o) => o.region).filter((s) => s && s.trim() !== ""),
    ),
  ).sort();

  const allPayrollOptions = PAYROLL_ACCOUNTS;

  // Outlets the SELECTED coordinator is assigned to (from their merch-account
  // outletsAssigned). The outlet dropdown is limited to these — not all outlets.
  const coordinatorOutletOptions = (() => {
    const assigned = formCoordinator?.outletsAssigned || [];
    if (!assigned.length) return [];
    const set = new Set(assigned);
    return RUNTIME_OUTLETS.filter((o) => set.has(o.outlet));
  })();

  // ── Rows (one per package) ──────────────────────────────────────────────────
  const rows = packages
    .map((p, i) => ({
      id: p._id || `tmp-${i}`,
      _raw: p,
      crvId: p.crvId || "—",
      coordinatorName: p.coordinatorName || "(unnamed)",
      payrollAccount: p.payrollAccount || "—",
      region: p.region || "",
      accountSupervisor: p.accountSupervisor || "",
      _outletNames: p.outlets || [],
    }))
    .filter((r) => {
      if (filterRegion !== "ALL" && r.region !== filterRegion) return false;
      if (filterPayroll !== "ALL" && r.payrollAccount !== filterPayroll)
        return false;
      const q = searchText.trim().toLowerCase();
      if (q) {
        const hay = [
          r.crvId,
          r.coordinatorName,
          r.payrollAccount,
          r.region,
          r.accountSupervisor,
          ...r._outletNames,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .map((r, idx) => ({ ...r, count: idx + 1 }));

  const totalPackages = rows.length;
  const totalOutlets = rows.reduce((s, r) => s + r._outletNames.length, 0);

  // ── Modal handlers ───────────────────────────────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setFormCoordinator(null);
    setFormOutlets([]);
    setFormPayroll("");
    setFormError("");
    setOpenModal(true);
  };

  const openEdit = (pkg) => {
    setEditing(pkg);
    setFormCoordinator(
      coordinators.find((c) => c._id === pkg.coordinatorId) || {
        _id: pkg.coordinatorId,
        lastName: pkg.coordinatorName,
        firstName: "",
      },
    );
    setFormOutlets(
      (pkg.outlets || [])
        .map((name) => RUNTIME_OUTLETS.find((o) => o.outlet === name))
        .filter(Boolean),
    );
    setFormPayroll(pkg.payrollAccount || "");
    setFormError("");
    setOpenModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setOpenModal(false);
    setEditing(null);
  };

  const savePackage = async () => {
    if (!formCoordinator) {
      setFormError("Please select a coordinator.");
      return;
    }
    if (formOutlets.length < 2) {
      setFormError("Select at least 2 outlets for the roving package.");
      return;
    }
    if (!formPayroll) {
      setFormError("Please select a payroll account.");
      return;
    }

    const payload = {
      coordinatorId: formCoordinator._id || "",
      coordinatorName: coordinatorLabel(formCoordinator).split(" — ")[0],
      accountSupervisor: formOutlets[0]?.accountSupervisor || "",
      region: formOutlets[0]?.region || "",
      outlets: formOutlets.map((o) => o.outlet),
      payrollAccount: formPayroll,
      updatedBy: localStorage.getItem("adminFullName") || "Unknown",
      updatedByRole: role || "",
    };

    try {
      setSaving(true);
      setFormError("");
      if (editing?._id) {
        await axios.put(`${API}/coordinator-roving/${editing._id}`, payload);
        notify("Coordinator roving package updated.");
      } else {
        const res = await axios.post(`${API}/coordinator-roving`, payload);
        notify(
          `Coordinator roving package created${
            res.data?.data?.crvId ? ` (${res.data.data.crvId})` : ""
          }.`,
        );
      }
      setOpenModal(false);
      setEditing(null);
      await fetchPackages();
    } catch (e) {
      console.error("Failed to save coordinator roving package:", e);
      setFormError(
        e.response?.data?.message || "Failed to save. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?._id) return;
    try {
      setDeleting(true);
      await axios.delete(`${API}/coordinator-roving/${deleteTarget._id}`);
      notify("Coordinator roving package deleted.");
      setDeleteTarget(null);
      await fetchPackages();
    } catch (e) {
      console.error("Failed to delete coordinator roving package:", e);
      notify("Failed to delete. Please try again.", "error");
    } finally {
      setDeleting(false);
    }
  };

  // ── Export ─────────────────────────────────────────────────────────────────
  const handleExport = () => {
    const XLSX = require("sheetjs-style");
    const headers = [
      "Coordinator Roving ID",
      "Coordinator",
      "Payroll Account",
      "Region",
      "Account Supervisor",
      "Outlet",
    ];
    const aoa = [headers];
    rows.forEach((r) => {
      const pkg = r._raw;
      (pkg.outlets || []).forEach((outletName) => {
        aoa.push([
          pkg.crvId,
          pkg.coordinatorName,
          pkg.payrollAccount,
          pkg.region,
          pkg.accountSupervisor,
          outletName,
        ]);
      });
    });

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = headers.map((h, i) => ({
      wch:
        Math.max(
          h.length,
          ...aoa.slice(1).map((row) => String(row[i]).length),
        ) + 4,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Coordinator Roving");
    const buffer = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `COORDINATOR_ROVING_${
      new Date().toISOString().split("T")[0]
    }.xlsx`;
    link.click();
  };

  // ── Columns ────────────────────────────────────────────────────────────────
  const columns = [
    {
      field: "count",
      headerName: "#",
      width: 60,
      headerAlign: "center",
      align: "center",
    },
    {
      field: "crvId",
      headerName: "Coordinator Roving ID",
      width: 180,
      renderCell: (p) => (
        <Chip
          label={p.row.crvId}
          size="small"
          sx={{
            fontWeight: 700,
            backgroundColor: "#e3f2fd",
            color: "#1565c0",
            fontFamily: "monospace",
          }}
        />
      ),
    },
    { field: "coordinatorName", headerName: "Coordinator", width: 220 },
    {
      field: "payrollAccount",
      headerName: "Payroll Account",
      width: 150,
      renderCell: (p) => (
        <Chip
          label={p.row.payrollAccount}
          size="small"
          sx={{ fontWeight: 600, backgroundColor: "#e8f5e9", color: "#2e7d32" }}
        />
      ),
    },
    { field: "region", headerName: "Region", width: 100 },
    {
      field: "outlets",
      headerName: "Assigned Outlets",
      width: 460,
      sortable: false,
      renderCell: (p) => (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 0.3,
            py: 0.5,
            height: "100%",
          }}
        >
          <Typography
            variant="caption"
            sx={{ color: "#64748b", fontWeight: 600 }}
          >
            {p.row._outletNames.length} outlets
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
            {p.row._outletNames.map((name) => (
              <Chip
                key={name}
                label={name}
                size="small"
                sx={{
                  height: 18,
                  fontSize: "10px",
                  maxWidth: 230,
                  backgroundColor: "#eceff1",
                  color: "#455a64",
                  fontWeight: 500,
                }}
              />
            ))}
          </Box>
        </Box>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 120,
      sortable: false,
      headerAlign: "center",
      align: "center",
      renderCell: (p) =>
        canEdit ? (
          <Box sx={{ display: "flex", gap: 0.5 }}>
            <Tooltip title="Edit package">
              <IconButton
                size="small"
                color="primary"
                onClick={() => openEdit(p.row._raw)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete package">
              <IconButton
                size="small"
                sx={{ color: "#c62828" }}
                onClick={() => setDeleteTarget(p.row._raw)}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        ) : (
          <Tooltip title="View only">
            <LockIcon sx={{ fontSize: 16, color: "#b0bec5" }} />
          </Tooltip>
        ),
    },
  ];

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <>
      <Topbar />
      <Sidebar />
      <Box
        sx={{
          marginLeft: { xs: 0, md: sidebarOpen ? "280px" : "70px" },
          transition: "margin-left 0.3s ease",
          minHeight: "100vh",
          backgroundColor: "#f5f7fa",
          paddingTop: "64px",
        }}
      >
        <Box sx={{ p: 3, maxWidth: "1800px", margin: "0 auto" }}>
          {/* Header */}
          <Paper
            elevation={0}
            sx={{
              background: "linear-gradient(135deg, #1e3a5f 0%, #2c5282 100%)",
              borderRadius: 3,
              p: 3,
              mb: 3,
              color: "white",
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Avatar
              src={EFClogo}
              variant="rounded"
              sx={{ width: 56, height: 56, bgcolor: "rgba(255,255,255,0.15)" }}
            />
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Coordinator Roving ID
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Assign a coordinator to a cluster of outlets and a payroll
                account — each gets an auto CRV ID.
              </Typography>
            </Box>
            {canEdit && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={openCreate}
                sx={{
                  backgroundColor: "#fff",
                  color: "#1e3a5f",
                  fontWeight: 700,
                  "&:hover": { backgroundColor: "#e2e8f0" },
                }}
              >
                Create Coordinator Roving ID
              </Button>
            )}
          </Paper>

          {/* Stat tiles */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <Card
                elevation={0}
                sx={{ border: "1px solid #e2e8f0", borderRadius: 2 }}
              >
                <CardContent>
                  <Typography
                    variant="caption"
                    sx={{ color: "#64748b", fontWeight: 600 }}
                  >
                    TOTAL COORDINATOR ROVING
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 700, color: "#1e3a5f" }}
                  >
                    {totalPackages}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card
                elevation={0}
                sx={{ border: "1px solid #e2e8f0", borderRadius: 2 }}
              >
                <CardContent>
                  <Typography
                    variant="caption"
                    sx={{ color: "#64748b", fontWeight: 600 }}
                  >
                    OUTLETS COVERED
                  </Typography>
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 700, color: "#2e6385" }}
                  >
                    {totalOutlets}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Action bar + filters */}
          <Paper
            elevation={0}
            sx={{ border: "1px solid #e2e8f0", borderRadius: 2, p: 2, mb: 2 }}
          >
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 2,
                alignItems: "center",
              }}
            >
              <TextField
                size="small"
                placeholder="Search CRV ID, coordinator, outlet, payroll…"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <SearchIcon sx={{ mr: 1, color: "#94a3b8" }} />
                  ),
                }}
                sx={{ minWidth: 320, flexGrow: 1 }}
              />
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Region</InputLabel>
                <Select
                  label="Region"
                  value={filterRegion}
                  onChange={(e) => setFilterRegion(e.target.value)}
                >
                  <MenuItem value="ALL">All Regions</MenuItem>
                  {regionOptions.map((r) => (
                    <MenuItem key={r} value={r}>
                      {r}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel>Payroll Account</InputLabel>
                <Select
                  label="Payroll Account"
                  value={filterPayroll}
                  onChange={(e) => setFilterPayroll(e.target.value)}
                >
                  <MenuItem value="ALL">All Accounts</MenuItem>
                  {allPayrollOptions.map((pa) => (
                    <MenuItem key={pa} value={pa}>
                      {pa}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                variant="outlined"
                startIcon={<FileDownloadIcon />}
                onClick={handleExport}
                sx={{ color: "#2E6385", borderColor: "#2E6385" }}
              >
                Export
              </Button>
            </Box>
          </Paper>

          {/* Grid */}
          <Paper
            elevation={0}
            sx={{ border: "1px solid #e2e8f0", borderRadius: 2 }}
          >
            <DataGrid
              autoHeight
              rows={rows}
              columns={columns}
              getRowId={(r) => r.id}
              getRowHeight={() => "auto"}
              loading={loading}
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{
                pagination: { paginationModel: { pageSize: 25 } },
              }}
              sx={{
                border: "none",
                "& .MuiDataGrid-columnHeaders": {
                  backgroundColor: "#f1f5f9",
                  fontWeight: 700,
                },
                "& .MuiDataGrid-cell": { alignItems: "flex-start", py: 1 },
              }}
            />
          </Paper>
        </Box>
      </Box>

      {/* ── Create / Edit modal ──────────────────────────────────────────── */}
      <Dialog open={openModal} onClose={closeModal} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: "#1e3a5f" }}>
          {editing ? "Edit Coordinator Roving" : "Create Coordinator Roving ID"}
          <IconButton
            onClick={closeModal}
            sx={{ position: "absolute", right: 12, top: 12 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {formError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {formError}
            </Alert>
          )}
          {editing?.crvId && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Coordinator Roving ID: <strong>{editing.crvId}</strong> (assigned
              automatically — cannot be changed)
            </Alert>
          )}
          <Grid container spacing={2}>
            {/* Coordinator */}
            <Grid item xs={12}>
              <Autocomplete
                options={coordinators}
                value={formCoordinator}
                onChange={(e, v) => {
                  setFormCoordinator(v);
                  // Reset outlets — the next list depends on the coordinator.
                  setFormOutlets([]);
                }}
                getOptionLabel={(c) => coordinatorLabel(c)}
                isOptionEqualToValue={(a, b) => a._id === b._id}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Coordinator * (EFC coordinator role)"
                    placeholder="Select coordinator…"
                    size="small"
                  />
                )}
                renderOption={(props, c) => (
                  <li {...props} key={c._id}>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {`${c.lastName || ""}, ${c.firstName || ""}`}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#64748b" }}>
                        {c.position}
                      </Typography>
                    </Box>
                  </li>
                )}
              />
            </Grid>

            {/* Outlets — limited to the selected coordinator's assigned outlets */}
            <Grid item xs={12}>
              <Autocomplete
                multiple
                options={coordinatorOutletOptions}
                value={formOutlets}
                onChange={(e, v) => setFormOutlets(v)}
                getOptionLabel={(o) => o.outlet || ""}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                filterSelectedOptions
                disabled={!formCoordinator}
                noOptionsText={
                  formCoordinator
                    ? "This coordinator has no assigned outlets."
                    : "Select a coordinator first."
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Assigned Outlets * (select 2 or more)"
                    placeholder={
                      formCoordinator
                        ? "Add outlet…"
                        : "Select a coordinator first"
                    }
                    size="small"
                    helperText={
                      formCoordinator
                        ? `${coordinatorOutletOptions.length} outlet(s) assigned to this coordinator`
                        : ""
                    }
                  />
                )}
                renderOption={(props, o) => (
                  <li {...props} key={o.id}>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {o.outlet}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#64748b" }}>
                        {o.region} · {o.accountSupervisor}
                        {o.payrollAccount ? ` · ${o.payrollAccount}` : ""}
                      </Typography>
                    </Box>
                  </li>
                )}
              />
            </Grid>

            {/* Payroll account — one account for the whole package */}
            <Grid item xs={12} md={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Payroll Account *</InputLabel>
                <Select
                  label="Payroll Account *"
                  value={formPayroll}
                  onChange={(e) => setFormPayroll(e.target.value)}
                >
                  {PAYROLL_ACCOUNTS.map((pa) => (
                    <MenuItem key={pa} value={pa}>
                      {pa}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>
                  One payroll account applies to the whole package.
                </FormHelperText>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={closeModal}
            startIcon={<CancelIcon />}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={savePackage}
            startIcon={<SaveIcon />}
            disabled={saving}
            sx={{
              backgroundColor: "#2E6385",
              "&:hover": { backgroundColor: "#1e4a66" },
            }}
          >
            {saving ? "Saving…" : editing ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Delete confirm ───────────────────────────────────────────────── */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Delete coordinator roving package?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            This will remove{" "}
            <strong>
              {deleteTarget?.crvId ? `${deleteTarget.crvId} — ` : ""}
              {deleteTarget?.coordinatorName}
            </strong>
            . The outlets and the coordinator record are not affected.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={confirmDelete}
            disabled={deleting}
            sx={{
              backgroundColor: "#c62828",
              "&:hover": { backgroundColor: "#8e1c1c" },
            }}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Snackbar ─────────────────────────────────────────────────────── */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3500}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={snack.sev}
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          sx={{ width: "100%" }}
        >
          {snack.msg}
        </Alert>
      </Snackbar>
    </>
  );
}
