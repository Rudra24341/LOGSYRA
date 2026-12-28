import { useEffect, useState } from "react";
import {
  checkBackendHealth,
  getEvents,
  getStats,
  uploadFile,
  getIntegrityResults,
  getUploadHistory
} from "./api";

import {
  LayoutDashboard,
  Upload,
  Files,
  History,
  GitCompareArrows,
  ShieldCheck,
  Search,
  Bell,
  ChevronRight,
  Activity,
  Database,
  FileText,
  Menu,
  X,
  CloudUpload,
  Trash2,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  XCircle,
} from "lucide-react";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Upload Logs", icon: Upload },
  { name: "Processed Events", icon: Files },
  { name: "Upload History", icon: History },
  { name: "Normalization", icon: GitCompareArrows },
  { name: "Integrity Verification", icon: ShieldCheck },
];

function App() {
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [integrityData, setIntegrityData] = useState({
    total_records: 0,
    verified_records: 0,
    mismatched_records: 0,
    results: [],
  });
  const [uploadHistory, setUploadHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [reprocessingId, setReprocessingId] = useState(null);
  const [reprocessMessage, setReprocessMessage] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [deleteMessage, setDeleteMessage] = useState("");

  const [integrityLoading, setIntegrityLoading] = useState(false);
  const [integrityError, setIntegrityError] = useState("");
  const [selectedIntegrityRecord, setSelectedIntegrityRecord] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loadingEvents, setLoadingEvents] = useState(true);

  // Normalization workspace state
  const [normalizationSearch, setNormalizationSearch] = useState("");
  const [normalizationSeverity, setNormalizationSeverity] = useState("All");
  const [normalizationStatus, setNormalizationStatus] = useState("All");
  const [selectedNormalizationRecord, setSelectedNormalizationRecord] = useState(null);

  const [stats, setStats] = useState({
    total_uploaded_files: 0,
    processed_records: 0,
    successful_records: 0,
    partial_records: 0,
    failed_records: 0,
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [processingSummary, setProcessingSummary] = useState(null);

  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);


  // Dashboard statistic cards
  const statCards = [
    {
      title: "Total Uploaded Files",
      value: stats.total_uploaded_files,
      icon: FileText,
      description: "Files received by LOGSYRA",
      color: "blue",
    },
    {
      title: "Processed Records",
      value: stats.processed_records,
      icon: Database,
      description: "Total records examined",
      color: "indigo",
    },
    {
      title: "Successful Records",
      value: stats.successful_records,
      icon: CheckCircle,
      description: "Successfully normalized",
      color: "emerald",
    },
    {
      title: "Partial Records",
      value: stats.partial_records,
      icon: AlertCircle,
      description: "Records needing review",
      color: "amber",
    },
    {
      title: "Failed Records",
      value: stats.failed_records,
      icon: XCircle,
      description: "Records not processed",
      color: "rose",
    },
  ];


  // Check backend connection
  useEffect(() => {
    checkBackendHealth()
      .then((data) => setBackendStatus(data.status))
      .catch(() => setBackendStatus("Disconnected"));
  }, []);

  // Fetch events and dashboard statistics
  useEffect(() => {
    getEvents()
      .then((data) => {
        setEvents(data.events || []);
      })
      .catch((error) => {
        console.error("Error loading events:", error);
      })
      .finally(() => {
        setLoadingEvents(false);
      });

    const loadStats = async () => {
      try {
        const data = await getStats();
        setStats(data);
      } catch (error) {
        console.error("Failed to load statistics:", error);
      }
    };

    loadStats();

    getUploadHistory()
      .then((data) => {
        setUploadHistory(data.uploads || []);
      })
      .catch((error) => {
        console.error("Failed to load upload history:", error);
      });

  }, []);

  // Upload selected file

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadMessage("Please select a file first.");
      return;
    }

    try {
      setUploading(true);
      setUploadMessage("Uploading and processing...");
      setProcessingSummary(null);

      const result = await uploadFile(selectedFile);

      const totalRecords =
        result.total_records ??
        (result.successful_records + result.failed_records);

      const successRate =
        totalRecords > 0
          ? Math.round(
            (result.successful_records / totalRecords) * 100
          )
          : 0;

      setProcessingSummary({
        filename: selectedFile.name,
        fileType: result.file_type,
        totalRecords,
        successfulRecords: result.successful_records,
        partialRecords: result.partial_records || 0,
        failedRecords: result.failed_records,
        successRate,
      });

      setUploadMessage(
        `Success! ${result.successful_records} records processed and ${result.failed_records} records need attention.`
      );

      setSelectedFile(null);

      const updatedData = await getEvents();
      setEvents(updatedData.events || []);

      const updatedStats = await getStats();
      setStats(updatedStats);

    } catch (error) {
      setUploadMessage(`Error: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const exportEventsToCSV = () => {
    const filteredEvents = events.filter((event) => {
      const matchesSearch =
        `${event.filename} ${event.message || event.raw_record}`
          .toLowerCase()
          .includes(eventSearch.toLowerCase());

      const matchesSeverity =
        severityFilter === "All" ||
        event.severity?.toUpperCase() === severityFilter;

      const matchesStatus =
        statusFilter === "All" ||
        event.processing_status?.toLowerCase() === statusFilter;

      return matchesSearch && matchesSeverity && matchesStatus;
    });

    const headers = [
      "Filename",
      "Timestamp",
      "Severity",
      "Message",
      "Status",
    ];

    const rows = filteredEvents.map((event) => [
      event.filename,
      event.timestamp || "Unknown",
      event.severity,
      event.message || event.raw_record,
      event.processing_status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "LOGSYRA_Processed_Events.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const downloadUniversalJSON = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/events/export"
      );

      if (!response.ok) {
        throw new Error("Failed to download normalized logs.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "LOGSYRA_Normalized_Logs.json";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Universal JSON export error:", error);
      alert(error.message || "Could not download the JSON file.");
    }
  };

  const handleIntegrityCheck = async () => {
    setIntegrityLoading(true);
    setIntegrityError("");

    try {
      const data = await getIntegrityResults();
      setIntegrityData(data);
    } catch (error) {
      setIntegrityError(error.message);
    } finally {
      setIntegrityLoading(false);
    }
  };
  const handleHistoryLoad = async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const data = await getUploadHistory();
      setUploadHistory(data.uploads);
    } catch (error) {
      setHistoryError(error.message);
    } finally {
      setHistoryLoading(false);
    }
  };
  const handleReprocess = async (uploadId) => {
    try {
      setReprocessingId(uploadId);
      setReprocessMessage("");

      const response = await fetch(
        `http://127.0.0.1:8000/api/history/${uploadId}/reprocess`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Reprocessing failed.");
      }

      setReprocessMessage(
        `Success! ${result.successful_records} records processed and ${result.failed_records} failed.`
      );

      // Refresh upload history
      const historyData = await getUploadHistory();
      setUploadHistory(historyData.uploads || []);

      // Refresh processed events
      const eventsData = await getEvents();
      setEvents(eventsData.events || []);

      // Refresh dashboard statistics
      const statsData = await getStats();
      setStats(statsData);

    } catch (error) {
      setReprocessMessage(`Error: ${error.message}`);
    } finally {
      setReprocessingId(null);
    }
  };

  const handleResetDemoDatabase = async () => {
    const confirmed = window.confirm(
      "WARNING: This will permanently delete ALL uploaded files, raw log records, and normalized events from LOGSYRA.\n\nThe database structure will remain intact, but all demo data will be erased and record IDs will restart.\n\nAre you sure you want to continue?"
    );

    if (!confirmed) return;

    const finalConfirmation = window.confirm(
      "Final confirmation: Reset the entire LOGSYRA demo database?"
    );

    if (!finalConfirmation) return;

    try {
      setResetLoading(true);
      setResetMessage("");

      const response = await fetch(
        "http://127.0.0.1:8000/api/history/reset-demo-database",
        { method: "POST" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Database reset failed."
        );
      }

      setUploadHistory([]);
      setEvents([]);
      setStats({
        total_uploaded_files: 0,
        processed_records: 0,
        successful_records: 0,
        partial_records: 0,
        failed_records: 0,
      });

      setSelectedNormalizationRecord(null);
      setSelectedIntegrityRecord(null);

      setIntegrityData({
        total_records: 0,
        verified_records: 0,
        mismatched_records: 0,
        results: [],
      });

      setResetMessage("Demo database reset successfully.");

    } catch (error) {
      setResetMessage(`Error: ${error.message}`);
    } finally {
      setResetLoading(false);
    }
  };


  const handleDelete = async (uploadId, filename) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${filename}"?\n\nThis will remove its upload history, original log records, and normalized events. This action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(uploadId);
      setDeleteMessage("");

      const response = await fetch(
        `http://127.0.0.1:8000/api/history/${uploadId}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Could not delete uploaded file."
        );
      }

      setDeleteMessage(
        `Successfully deleted ${result.filename}.`
      );

      // Refresh upload history
      const historyData = await getUploadHistory();
      setUploadHistory(historyData.uploads || []);

      // Refresh processed events
      const eventsData = await getEvents();
      setEvents(eventsData.events || []);

      // Refresh dashboard statistics
      const statsData = await getStats();
      setStats(statsData);

      // Clear selected records that may belong to deleted data
      setSelectedNormalizationRecord(null);
      setSelectedIntegrityRecord(null);

      // Refresh integrity results
      setIntegrityData({
        total_records: 0,
        verified_records: 0,
        mismatched_records: 0,
        results: [],
      });

    } catch (error) {
      setDeleteMessage(`Error: ${error.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  // Convert the API response into a consistent display shape.
  // The current backend normalizes timestamp, severity, message and status.
  const normalizationRows = events.map((event) => {
    let normalized = {};

    try {
      normalized = typeof event.normalized_data === "string"
        ? JSON.parse(event.normalized_data)
        : (event.normalized_data || {});
    } catch (error) {
      normalized = {};
    }

    return {
      ...event,
      normalized,
      normalizedTimestamp: normalized.timestamp || event.timestamp || "Not available",
      normalizedSeverity: (normalized.severity || event.severity || "UNKNOWN").toUpperCase(),
      normalizedMessage: normalized.message || event.message || "Not available",
      normalizedStatus: (normalized.processing_status || event.processing_status || "unknown").toLowerCase(),
    };
  });

  const filteredNormalizationRows = normalizationRows.filter((record) => {
    const searchableText = [
      record.filename,
      record.raw_record,
      record.normalizedMessage,
      record.normalizedTimestamp,
      record.normalizedSeverity,
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(normalizationSearch.toLowerCase());
    const matchesSeverity = normalizationSeverity === "All" || record.normalizedSeverity === normalizationSeverity;
    const matchesStatus = normalizationStatus === "All" || record.normalizedStatus === normalizationStatus;

    return matchesSearch && matchesSeverity && matchesStatus;
  });

  const exportNormalizationCSV = () => {
    if (filteredNormalizationRows.length === 0) {
      alert("There are no normalization records to export.");
      return;
    }

    const headers = [
      "Record ID", "Filename", "Raw Record", "Timestamp", "Severity",
      "Normalized Message", "Processing Status"
    ];
    const rows = filteredNormalizationRows.map((record) => [
      record.id,
      record.filename,
      record.raw_record,
      record.normalizedTimestamp,
      record.normalizedSeverity,
      record.normalizedMessage,
      record.normalizedStatus,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "LOGSYRA_Normalized_Events.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportNormalizationJSON = () => {
    if (filteredNormalizationRows.length === 0) {
      alert("There are no normalization records to export.");
      return;
    }

    const exportData = filteredNormalizationRows.map((record) => ({
      id: record.id,
      filename: record.filename,
      raw_record: record.raw_record,
      normalized: record.normalized,
      processing_status: record.normalizedStatus,
    }));
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "LOGSYRA_Normalized_Events.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportIntegrityReport = () => {
    if (integrityData.results.length === 0) {
      alert("No integrity results available. Run verification first.");
      return;
    }

    const headers = [
      "Record ID",
      "Raw Log Record",
      "Stored SHA-256",
      "Calculated SHA-256",
      "Status",
    ];

    const rows = integrityData.results.map((record) => [
      record.id,
      record.raw_record,
      record.stored_hash,
      record.current_hash,
      record.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "LOGSYRA_Integrity_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };


  const formatDistribution = Object.entries(
    uploadHistory.reduce((counts, upload) => {
      const format = String(upload.file_type || "Unknown").toUpperCase();
      counts[format] = (counts[format] || 0) + 1;
      return counts;
    }, {})
  ).map(([format, count]) => ({
    format,
    count,
    percentage:
      uploadHistory.length > 0
        ? Math.round((count / uploadHistory.length) * 100)
        : 0,
  }));


  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      `${event.filename || ""} ${event.message || event.raw_record || ""}`
        .toLowerCase()
        .includes(eventSearch.toLowerCase());

    const matchesSeverity =
      severityFilter === "All" ||
      event.severity?.toUpperCase() === severityFilter;

    const matchesStatus =
      statusFilter === "All" ||
      event.processing_status?.toLowerCase() === statusFilter;

    return matchesSearch && matchesSeverity && matchesStatus;
  });


  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}


      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-700 bg-[#14243B] text-white shadow-xl shadow-slate-900/10 transition-all duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-slate-700 px-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200">
                <Activity size={21} strokeWidth={2.5} />
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-white">
                LOG<span className="text-cyan-400">SYRA</span>
              </h1>
            </div>

            <p className="mt-1 ml-11 text-[11px] font-medium tracking-wide text-slate-400">
              UNIVERSAL LOG FRAMEWORK
            </p>
          </div>

          <button
            className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-4 py-7">
          <p className="mb-4 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1.5">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActivePage(item.name);
                    setSidebarOpen(false);
                  }}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${active
                    ? "bg-blue-500/15 text-cyan-300 shadow-sm ring-1 ring-blue-400/20"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-cyan-400" />
                  )}

                  <Icon
                    size={19}
                    strokeWidth={active ? 2.3 : 1.8}
                    className={`transition-colors ${active
                      ? "text-cyan-400"
                      : "text-slate-400 group-hover:text-white"
                      }`}
                  />

                  <span>{item.name}</span>

                  {active && (
                    <ChevronRight
                      size={16}
                      className="ml-auto text-cyan-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar */}
        <div className="border-t border-slate-700 p-4">
          <div className="rounded-xl border border-slate-700 bg-[#1E344F] p-4 transition hover:bg-[#243D5C]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-cyan-400">
                <ShieldCheck size={18} />
              </div>

              <span className="text-sm font-semibold text-white">
                Local Processing
              </span>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-300">
              LOGSYRA processes and stores data locally on your system.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-semibold text-emerald-400">
                Local environment
              </span>
            </div>
          </div>
        </div>
      </aside>


      {/* Main Content */}
      <main className="min-h-screen lg:ml-64">

        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-xs text-slate-400">
                Workspace / {activePage}
              </p>
              <h2 className="mt-1 text-lg font-semibold">
                {activePage}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 sm:flex">
              <Search size={17} className="text-slate-400" />
              <span className="text-sm text-slate-400">
                Search coming soon
              </span>
            </div>

            <div
              className="rounded-lg border border-slate-200 p-2 text-slate-500"
              title="Notifications are not enabled"
            >
              <Bell size={19} />
            </div>

            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-600 sm:flex">
              L
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">

          {/* OVERVIEW PAGE */}
          {activePage === "Overview" && (
            <>
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    Welcome to LOGSYRA
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    Universal log preprocessing and normalization platform.
                  </p>
                </div>

                <button
                  onClick={() => setActivePage("Upload Logs")}
                  className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <Upload size={17} />
                  Upload Logs
                </button>
              </div>


              {/* Statistics */}
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
                {statCards.map((stat) => {
                  const Icon = stat.icon;

                  const colorStyles = {
                    blue: "bg-blue-50 text-blue-600",
                    indigo: "bg-indigo-50 text-indigo-600",
                    emerald: "bg-emerald-50 text-emerald-600",
                    amber: "bg-amber-50 text-amber-600",
                    rose: "bg-rose-50 text-rose-600",
                  };

                  return (
                    <div
                      key={stat.title}
                      className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/50"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-500">
                            {stat.title}
                          </p>

                          <h3 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                            {stat.value.toLocaleString()}
                          </h3>
                        </div>

                        <div className={`rounded-xl p-3 ${colorStyles[stat.color]}`}>
                          <Icon size={21} strokeWidth={2} />
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="text-xs text-slate-400">
                          {stat.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>


              {/* Dashboard Sections */}
              <div className="mt-7 grid gap-6 xl:grid-cols-3">



                {/* Processing Activity */}
                <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:shadow-slate-200/50 xl:col-span-2">
                  {/* Decorative background */}
                  <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-blue-50/80 blur-2xl" />

                  <div className="relative flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-slate-800">
                        Processing Activity
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Overview of processed log events
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-blue-600">
                      <Activity size={21} />
                    </div>
                  </div>

                  <div className="relative mt-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        Total Events Retrieved
                      </p>

                      <div className="mt-2 flex items-baseline gap-2">
                        <h4 className="text-5xl font-bold tracking-tight text-slate-900">
                          {events.length.toLocaleString()}
                        </h4>
                        <span className="text-sm font-medium text-slate-400">
                          {events.length === 1 ? "event" : "events"}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${events.length > 0 ? "bg-emerald-500" : "bg-slate-300"}`} />
                        <p className="text-xs font-medium text-slate-500">
                          {events.length > 0
                            ? "Processed events are available"
                            : "Waiting for your first log upload"}
                        </p>
                      </div>
                    </div>

                    <div className="flex h-32 w-full items-center justify-center rounded-xl border border-slate-100 bg-slate-50/80 sm:w-52">
                      <div className="text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm">
                          <Database size={27} />
                        </div>
                        <p className="mt-3 text-xs font-semibold text-slate-500">
                          LOGSYRA Engine
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Log processing overview
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="relative mt-7 border-t border-slate-100 pt-4">
                    <p className="text-xs leading-5 text-slate-400">
                      {events.length > 0
                        ? "Your processed log records are stored and available in the Processed Events section."
                        : "Upload a log file to begin processing and view your event activity here."}
                    </p>
                  </div>
                </div>




                {/* Format Distribution */}
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:shadow-slate-200/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-slate-800">
                        Log Format Distribution
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Uploaded file formats
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-blue-600">
                      <FileText size={21} />
                    </div>
                  </div>

                  {formatDistribution.length > 0 ? (
                    <div className="mt-8 space-y-6">
                      {formatDistribution.map((item) => (
                        <div key={item.format}>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-700">
                              {item.format}
                            </span>
                            <span className="text-sm font-medium text-slate-500">
                              {item.count} {item.count === 1 ? "file" : "files"}
                            </span>
                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-500 transition-all duration-500"
                              style={{ width: `${item.percentage}%` }}
                            />
                          </div>

                          <p className="mt-1 text-right text-xs text-slate-400">
                            {item.percentage}%
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-64 flex-col items-center justify-center text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50">
                        <Database size={28} className="text-slate-300" />
                      </div>

                      <h4 className="mt-4 text-sm font-semibold text-slate-700">
                        No format data available
                      </h4>

                      <p className="mt-2 max-w-52 text-xs leading-5 text-slate-400">
                        Upload your log files to view their format distribution here.
                      </p>
                    </div>
                  )}
                </div>
              </div>



              {/* Recent Events */}
              <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                  <div>
                    <h3 className="text-base font-semibold text-slate-800">
                      Recent Events
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Latest normalized log records
                    </p>
                  </div>

                  <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                    <Files size={19} />
                  </div>
                </div>

                {/* Content */}
                {loadingEvents ? (
                  <div className="flex min-h-52 flex-col items-center justify-center">
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
                    <p className="mt-3 text-sm text-slate-400">
                      Loading recent events...
                    </p>
                  </div>
                ) : events.length === 0 ? (
                  <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
                      <Files size={28} className="text-slate-300" />
                    </div>

                    <h4 className="mt-4 text-sm font-semibold text-slate-700">
                      No events available yet
                    </h4>

                    <p className="mt-2 max-w-xs text-xs leading-5 text-slate-400">
                      Upload a log file to see your normalized records and processing status here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="whitespace-nowrap px-6 py-4">Timestamp</th>
                          <th className="px-6 py-4">Severity</th>
                          <th className="px-6 py-4">Message</th>
                          <th className="px-6 py-4">Source File</th>
                          <th className="px-6 py-4">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {events.slice(0, 5).map((event) => {
                          let normalized = {};

                          try {
                            normalized = JSON.parse(event.normalized_data);
                          } catch (error) {
                            console.error("Invalid normalized event data:", error);
                          }

                          const severity = (event.severity || "UNKNOWN").toUpperCase();

                          const severityStyle =
                            severity === "ERROR" || severity === "CRITICAL"
                              ? "bg-red-50 text-red-700 ring-red-100"
                              : severity === "WARNING"
                                ? "bg-amber-50 text-amber-700 ring-amber-100"
                                : severity === "INFO"
                                  ? "bg-blue-50 text-blue-700 ring-blue-100"
                                  : "bg-slate-100 text-slate-600 ring-slate-200";

                          const status = (event.processing_status || "UNKNOWN").toUpperCase();

                          const statusStyle =
                            status === "SUCCESS"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                              : status === "PARTIAL"
                                ? "bg-amber-50 text-amber-700 ring-amber-100"
                                : status === "FAILED"
                                  ? "bg-red-50 text-red-700 ring-red-100"
                                  : "bg-slate-100 text-slate-600 ring-slate-200";

                          return (
                            <tr
                              key={event.id}
                              className="transition-colors duration-150 hover:bg-slate-50/80"
                            >
                              <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                                {event.timestamp || "Unknown"}
                              </td>

                              <td className="px-6 py-4">
                                <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${severityStyle}`}>
                                  {severity}
                                </span>
                              </td>

                              <td className="max-w-xs px-6 py-4 text-sm text-slate-700">
                                <p className="truncate" title={normalized.message || event.raw_record}>
                                  {normalized.message || event.raw_record}
                                </p>
                              </td>

                              <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                                {event.filename}
                              </td>

                              <td className="px-6 py-4">
                                <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyle}`}>
                                  {status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* UPLOAD LOGS PAGE */}
          {activePage === "Upload Logs" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <CloudUpload size={28} />
                </div>

                <div>
                  <h2 className="text-xl font-semibold">
                    Upload Log File
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Upload a file to normalize and process its log records.
                  </p>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border-2 border-dashed border-blue-200 bg-slate-50/70 p-10 text-center transition-all duration-200 hover:border-blue-400 hover:bg-blue-50/30">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                  <CloudUpload size={32} />
                </div>

                <h3 className="mt-5 text-base font-semibold text-slate-800">
                  Choose a log file to upload
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Supported extensions: .log, .txt, .json, .csv
                </p>

                <input
                  type="file"
                  accept=".log,.txt,.json,.csv"
                  onChange={(event) => {
                    setSelectedFile(event.target.files?.[0] || null);
                    setUploadMessage("");
                  }}
                  className="mx-auto mt-6 block max-w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                />

                {selectedFile && (
                  <div className="mx-auto mt-5 max-w-md rounded-lg border border-slate-200 bg-white p-4 text-left">
                    <div className="flex items-center gap-3">
                      <FileText className="shrink-0 text-blue-600" size={22} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {(selectedFile.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  <Upload size={17} />
                  {uploading ? "Processing..." : "Upload and Process"}
                </button>

                {uploadMessage && (
                  <p
                    className={`mt-5 text-sm font-medium ${uploadMessage.startsWith("Error")
                      ? "text-red-600"
                      : uploadMessage.startsWith("Success")
                        ? "text-green-700"
                        : "text-blue-600"
                      }`}
                  >
                    {uploadMessage}
                  </p>
                )}


                {processingSummary && (
                  <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm">

                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-800">
                          Processing Summary
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {processingSummary.filename}
                        </p>
                      </div>

                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        Processing Completed
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                      {/* Total Records */}
                      <div className="rounded-lg bg-slate-50 p-4">
                        <p className="text-sm text-slate-500">Total Records</p>
                        <h4 className="mt-2 text-2xl font-bold text-slate-800">
                          {processingSummary.totalRecords}
                        </h4>
                      </div>

                      {/* Successful Records */}
                      <div className="rounded-lg bg-green-50 p-4">
                        <p className="text-sm text-green-700">Successful Records</p>
                        <h4 className="mt-2 text-2xl font-bold text-green-700">
                          {processingSummary.successfulRecords}
                        </h4>
                      </div>

                      {/* Partial Records */}
                      <div className="rounded-lg bg-amber-50 p-4">
                        <p className="text-sm text-amber-700">Partial Records</p>
                        <h4 className="mt-2 text-2xl font-bold text-amber-700">
                          {processingSummary.partialRecords}
                        </h4>
                      </div>

                      {/* Failed Records */}
                      <div className="rounded-lg bg-red-50 p-4">
                        <p className="text-sm text-red-700">Failed Records</p>
                        <h4 className="mt-2 text-2xl font-bold text-red-700">
                          {processingSummary.failedRecords}
                        </h4>
                      </div>

                      {/* Success Rate */}
                      <div className="rounded-lg bg-blue-50 p-4">
                        <p className="text-sm text-blue-700">Success Rate</p>
                        <h4 className="mt-2 text-2xl font-bold text-blue-700">
                          {processingSummary.successRate}%
                        </h4>
                      </div>

                    </div>

                    {/* Processing Progress */}
                    <div className="mt-5">
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="font-medium text-slate-600">
                          Processing success
                        </span>
                        <span className="font-semibold text-slate-800">
                          {processingSummary.successRate}%
                        </span>
                      </div>

                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-green-500 transition-all duration-500"
                          style={{
                            width: `${processingSummary.successRate}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Detected Format */}
                    <div className="mt-5 border-t border-slate-100 pt-4 text-sm text-slate-500">
                      Detected Format:{" "}
                      <span className="font-semibold uppercase text-slate-700">
                        {processingSummary.fileType || "Unknown"}
                      </span>
                    </div>

                  </div>
                )}


              </div>

              <div className="mt-6 rounded-lg bg-blue-50 p-4">
                <p className="text-sm font-semibold text-blue-800">
                  What happens after upload?
                </p>
                <p className="mt-2 text-sm leading-6 text-blue-700">
                  LOGSYRA stores the original log records, calculates SHA-256
                  hashes, and attempts to normalize supported log entries.
                </p>
              </div>
            </div>
          )}


          {/* PROCESSED EVENTS PAGE */}
          {activePage === "Processed Events" && (
            <div className="space-y-6">

              {/* Page Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                    Processed Events
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Explore and manage normalized log events from uploaded files.
                  </p>
                </div>

                <button
                  onClick={exportEventsToCSV}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Export CSV
                </button>
              </div>

              {/* Events Table Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* Search and Filters */}
                <div className="space-y-4 border-b border-slate-100 p-5">

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-800">
                        Normalized Log Records
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Showing {filteredEvents.length} of {events.length} events
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 md:flex-row">

                    {/* Search */}
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Search by filename or log message..."
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    {/* Severity Filter */}
                    <select
                      value={severityFilter}
                      onChange={(e) => setSeverityFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                    >
                      <option value="All">All Severities</option>
                      <option value="INFO">INFO</option>
                      <option value="WARNING">WARNING</option>
                      <option value="ERROR">ERROR</option>
                      <option value="DEBUG">DEBUG</option>
                      <option value="CRITICAL">CRITICAL</option>
                      <option value="UNKNOWN">UNKNOWN</option>
                    </select>

                    {/* Status Filter */}
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                    >
                      <option value="All">All Statuses</option>
                      <option value="success">Success</option>
                      <option value="partial">Partial</option>
                      <option value="failed">Failed</option>
                    </select>

                  </div>
                </div>

                {/* Events Table */}
                <div className="overflow-x-auto">

                  <table className="w-full min-w-[950px] text-left text-sm">

                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-4 font-semibold">Filename</th>
                        <th className="px-5 py-4 font-semibold">Timestamp</th>
                        <th className="px-5 py-4 font-semibold">Severity</th>
                        <th className="px-5 py-4 font-semibold">Message</th>
                        <th className="px-5 py-4 font-semibold">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {filteredEvents.map((event) => (
                        <tr
                          key={event.id}
                          className="transition hover:bg-slate-50/80"
                        >

                          {/* Filename */}
                          <td className="px-5 py-4 font-medium text-slate-800">
                            {event.filename || "Unknown"}
                          </td>

                          {/* Timestamp */}
                          <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                            {event.timestamp || "Unknown"}
                          </td>

                          {/* Severity */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${event.severity?.toUpperCase() === "ERROR" ||
                                event.severity?.toUpperCase() === "CRITICAL"
                                ? "bg-red-50 text-red-700"
                                : event.severity?.toUpperCase() === "WARNING"
                                  ? "bg-amber-50 text-amber-700"
                                  : event.severity?.toUpperCase() === "INFO"
                                    ? "bg-blue-50 text-blue-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                            >
                              {event.severity || "UNKNOWN"}
                            </span>
                          </td>

                          {/* Message */}
                          <td className="max-w-md px-5 py-4 text-slate-600">
                            <div className="line-clamp-2">
                              {event.message || event.raw_record || "No message available"}
                            </div>
                          </td>

                          {/* Processing Status */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${event.processing_status?.toLowerCase() === "success"
                                ? "bg-green-50 text-green-700"
                                : event.processing_status?.toLowerCase() === "partial"
                                  ? "bg-amber-50 text-amber-700"
                                  : event.processing_status?.toLowerCase() === "failed"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                            >
                              {event.processing_status || "Unknown"}
                            </span>
                          </td>

                        </tr>
                      ))}

                      {/* Empty State */}
                      {filteredEvents.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-5 py-14 text-center">
                            <p className="font-semibold text-slate-700">
                              No matching events found
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              Try changing your search or filter selections.
                            </p>
                          </td>
                        </tr>
                      )}

                    </tbody>
                  </table>
                </div>

              </div>
            </div>
          )}





          {/* INTEGRITY VERIFICATION PAGE */}
          {activePage === "Integrity Verification" && (
            <div className="space-y-6">

              {/* Page Header */}
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                    Integrity Verification
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Verify the authenticity of stored log records using SHA-256 hashing.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">

                  <button
                    onClick={exportIntegrityReport}
                    disabled={integrityData.results.length === 0}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export Report
                  </button>

                  <button
                    onClick={handleIntegrityCheck}
                    disabled={integrityLoading}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {integrityLoading ? "Verifying..." : "Run Verification"}
                  </button>

                </div>
              </div>

              {/* Error Message */}
              {integrityError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {integrityError}
                </div>
              )}

              {/* Verification Summary */}
              <div className="grid gap-4 sm:grid-cols-3">

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">
                    Total Records
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-slate-800">
                    {integrityData.total_records}
                  </h3>
                  <p className="mt-2 text-xs text-slate-400">
                    Records checked
                  </p>
                </div>

                <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">
                    Verified Records
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-green-600">
                    {integrityData.verified_records}
                  </h3>
                  <p className="mt-2 text-xs text-green-600">
                    Hashes successfully matched
                  </p>
                </div>

                <div className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">
                    Integrity Mismatches
                  </p>
                  <h3 className="mt-3 text-3xl font-bold text-red-600">
                    {integrityData.mismatched_records}
                  </h3>
                  <p className="mt-2 text-xs text-red-600">
                    Hashes that did not match
                  </p>
                </div>

              </div>

              {/* Verification Information */}
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-blue-100 p-2">
                    <span className="text-sm font-bold text-blue-700">SHA</span>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-800">
                      SHA-256 Integrity Check
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      LOGSYRA compares the stored hash of each original log record
                      with a newly calculated hash. Matching hashes indicate that
                      the record content is unchanged relative to the stored hash.
                    </p>
                  </div>
                </div>
              </div>

              {/* Verification Results */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Verification Results
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Select a record to inspect its SHA-256 hash comparison.
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {integrityData.results.length} Records
                  </span>
                </div>

                {integrityLoading && integrityData.results.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      Running integrity verification...
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Comparing stored and calculated hashes.
                    </p>
                  </div>
                ) : integrityData.results.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="font-semibold text-slate-700">
                      No verification results available
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Click Run Verification to check your stored log records.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">

                    <table className="w-full min-w-[750px] text-left text-sm">

                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <th className="px-5 py-4 font-semibold">Record ID</th>
                          <th className="px-5 py-4 font-semibold">Raw Log Record</th>
                          <th className="px-5 py-4 font-semibold">SHA-256 Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">

                        {integrityData.results.map((record) => (
                          <tr
                            key={record.id}
                            onClick={() =>
                              setSelectedIntegrityRecord(
                                selectedIntegrityRecord?.id === record.id
                                  ? null
                                  : record
                              )
                            }
                            className={`cursor-pointer transition hover:bg-blue-50/50 ${selectedIntegrityRecord?.id === record.id
                              ? "bg-blue-50"
                              : ""
                              }`}
                          >

                            <td className="px-5 py-4">
                              <span className="font-semibold text-slate-800">
                                #{record.id}
                              </span>
                            </td>

                            <td className="max-w-lg break-words px-5 py-4 text-slate-600">
                              {record.raw_record || "Not available"}
                            </td>

                            <td className="px-5 py-4">
                              {record.status === "Verified" ? (
                                <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                                  <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                  Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                                  Integrity Mismatch
                                </span>
                              )}
                            </td>

                          </tr>
                        ))}

                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Selected Record Details */}
              {selectedIntegrityRecord && (
                <div className="space-y-5 rounded-xl border border-blue-100 bg-white p-5 shadow-sm">

                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">
                        Record #{selectedIntegrityRecord.id} Details
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        SHA-256 integrity comparison
                      </p>
                    </div>

                    <button
                      onClick={() => setSelectedIntegrityRecord(null)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      Close Details
                    </button>
                  </div>

                  {/* Original Record */}
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-slate-700">
                      Original Log Record
                    </h4>

                    <div className="break-words rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                      {selectedIntegrityRecord.raw_record || "Not available"}
                    </div>
                  </div>

                  {/* Stored Hash */}
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-slate-700">
                      Stored SHA-256 Hash
                    </h4>

                    <div className="break-all rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-6 text-slate-700">
                      {selectedIntegrityRecord.stored_hash || "Not available"}
                    </div>
                  </div>

                  {/* Calculated Hash */}
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-slate-700">
                      Calculated SHA-256 Hash
                    </h4>

                    <div className="break-all rounded-lg border border-blue-100 bg-blue-50/40 p-4 font-mono text-xs leading-6 text-slate-700">
                      {selectedIntegrityRecord.current_hash || "Not available"}
                    </div>
                  </div>

                  {/* Verification Result */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        Verification Result
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Comparison of stored and calculated hashes
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${selectedIntegrityRecord.status === "Verified"
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                        }`}
                    >
                      {selectedIntegrityRecord.status}
                    </span>
                  </div>

                </div>
              )}

            </div>
          )}


          {/* UPLOAD HISTORY PAGE */}
          {activePage === "Upload History" && (
            <div className="space-y-6">

              {/* Page Header */}
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                  Upload History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Monitor, manage, and review all previously uploaded log files.
                </p>
              </div>

              {/* Error Message */}
              {historyError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {historyError}
                </div>
              )}

              {/* Main Card */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* Card Header */}
                <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">

                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">
                      Uploaded Files
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {uploadHistory.length} files found in your database
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">

                    <button
                      onClick={handleHistoryLoad}
                      disabled={historyLoading || resetLoading}
                      className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {historyLoading ? "Loading..." : "Refresh History"}
                    </button>

                    <button
                      onClick={handleResetDemoDatabase}
                      disabled={
                        resetLoading ||
                        deletingId !== null ||
                        reprocessingId !== null
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw size={15} />
                      {resetLoading ? "Resetting..." : "Reset Database"}
                    </button>

                  </div>
                </div>

                {/* Action Messages */}
                <div className="space-y-2 px-5 pt-4">

                  {reprocessMessage && (
                    <div className={`rounded-lg border p-3 text-sm font-medium ${reprocessMessage.startsWith("Error")
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-green-200 bg-green-50 text-green-700"
                      }`}>
                      {reprocessMessage}
                    </div>
                  )}

                  {deleteMessage && (
                    <div className={`rounded-lg border p-3 text-sm font-medium ${deleteMessage.startsWith("Error")
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-green-200 bg-green-50 text-green-700"
                      }`}>
                      {deleteMessage}
                    </div>
                  )}

                  {resetMessage && (
                    <div className={`rounded-lg border p-3 text-sm font-medium ${resetMessage.startsWith("Error")
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-green-200 bg-green-50 text-green-700"
                      }`}>
                      {resetMessage}
                    </div>
                  )}

                </div>

                {/* Upload History Table */}
                <div className="overflow-x-auto p-5">

                  <table className="w-full min-w-[1050px] text-left text-sm">

                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        <th className="rounded-l-lg px-4 py-4 font-semibold">Filename</th>
                        <th className="px-4 py-4 font-semibold">Type</th>
                        <th className="px-4 py-4 font-semibold">Total</th>
                        <th className="px-4 py-4 font-semibold">Successful</th>
                        <th className="px-4 py-4 font-semibold">Failed</th>
                        <th className="px-4 py-4 font-semibold">Status</th>
                        <th className="px-4 py-4 font-semibold">Upload Date</th>
                        <th className="rounded-r-lg px-4 py-4 font-semibold">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {uploadHistory.map((file) => (
                        <tr
                          key={file.id}
                          className="transition hover:bg-slate-50/80"
                        >

                          {/* Filename */}
                          <td className="px-4 py-4">
                            <div className="font-semibold text-slate-800">
                              {file.filename}
                            </div>
                            <div className="mt-1 text-xs text-slate-400">
                              File ID: #{file.id}
                            </div>
                          </td>

                          {/* File Type */}
                          <td className="px-4 py-4">
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold uppercase text-slate-600">
                              {file.file_type}
                            </span>
                          </td>

                          {/* Total Records */}
                          <td className="px-4 py-4 font-medium text-slate-700">
                            {file.total_records ?? 0}
                          </td>

                          {/* Successful */}
                          <td className="px-4 py-4 font-semibold text-green-600">
                            {file.successful_records ?? 0}
                          </td>

                          {/* Failed */}
                          <td className="px-4 py-4 font-semibold text-red-600">
                            {file.failed_records ?? 0}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${file.processing_status === "processed"
                                ? "bg-green-50 text-green-700"
                                : file.processing_status === "failed"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                                }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${file.processing_status === "processed"
                                ? "bg-green-500"
                                : file.processing_status === "failed"
                                  ? "bg-red-500"
                                  : "bg-amber-500"
                                }`} />
                              {file.processing_status}
                            </span>
                          </td>

                          {/* Upload Date */}
                          <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                            {file.upload_timestamp}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">

                              {file.processing_status !== "processed" && (
                                <button
                                  onClick={() => handleReprocess(file.id)}
                                  disabled={
                                    reprocessingId !== null ||
                                    deletingId !== null
                                  }
                                  className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {reprocessingId === file.id
                                    ? "Processing..."
                                    : "Reprocess"}
                                </button>
                              )}

                              {file.processing_status === "processed" && (
                                <span className="whitespace-nowrap text-xs font-medium text-green-600">
                                  Completed
                                </span>
                              )}

                              <button
                                onClick={() => handleDelete(file.id, file.filename)}
                                disabled={
                                  deletingId !== null ||
                                  reprocessingId !== null
                                }
                                title="Delete uploaded file"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 size={13} />
                                {deletingId === file.id ? "Deleting..." : "Delete"}
                              </button>

                            </div>
                          </td>

                        </tr>
                      ))}

                      {/* Loading State */}
                      {historyLoading && uploadHistory.length === 0 && (
                        <tr>
                          <td colSpan="8" className="px-4 py-12 text-center">
                            <p className="text-sm font-medium text-slate-600">
                              Loading upload history...
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Retrieving records from the database.
                            </p>
                          </td>
                        </tr>
                      )}

                      {/* Empty State */}
                      {uploadHistory.length === 0 && !historyLoading && (
                        <tr>
                          <td colSpan="8" className="px-4 py-12 text-center">
                            <div className="text-sm font-semibold text-slate-700">
                              No upload history found
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Upload a log file or refresh the history to see records here.
                            </p>
                          </td>
                        </tr>
                      )}

                    </tbody>
                  </table>
                </div>

              </div>
            </div>
          )}




          {/* NORMALIZATION WORKSPACE */}
          {activePage === "Normalization" && (
            <div className="space-y-6">

              {/* Page Header */}
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-800">
                    Normalization Workspace
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Compare original log records with their standardized LOGSYRA output.
                  </p>
                </div>

                {/* Export Actions */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={exportNormalizationCSV}
                    disabled={filteredNormalizationRows.length === 0}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export CSV
                  </button>

                  <button
                    onClick={exportNormalizationJSON}
                    disabled={filteredNormalizationRows.length === 0}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export Filtered JSON
                  </button>

                  <button
                    onClick={downloadUniversalJSON}
                    className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Download Universal JSON
                  </button>
                </div>
              </div>

              {/* Statistics */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">Records Retrieved</p>
                  <h3 className="mt-3 text-3xl font-bold text-slate-800">
                    {normalizationRows.length}
                  </h3>
                  <p className="mt-2 text-xs text-slate-400">Total available records</p>
                </div>

                <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">Successfully Normalized</p>
                  <h3 className="mt-3 text-3xl font-bold text-green-600">
                    {normalizationRows.filter(
                      (record) => record.normalizedStatus === "success"
                    ).length}
                  </h3>
                  <p className="mt-2 text-xs text-green-600">Completed normalization</p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">Partial Records</p>
                  <h3 className="mt-3 text-3xl font-bold text-amber-600">
                    {normalizationRows.filter(
                      (record) => record.normalizedStatus === "partial"
                    ).length}
                  </h3>
                  <p className="mt-2 text-xs text-amber-600">Incomplete normalization</p>
                </div>

                <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
                  <p className="text-sm font-medium text-slate-500">Filtered Results</p>
                  <h3 className="mt-3 text-3xl font-bold text-blue-600">
                    {filteredNormalizationRows.length}
                  </h3>
                  <p className="mt-2 text-xs text-blue-500">Matching your filters</p>
                </div>

              </div>

              {/* Search and Filters */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

                <div className="mb-4">
                  <h3 className="font-semibold text-slate-800">Search and Filters</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Find specific records using keywords, severity, or processing status.
                  </p>
                </div>

                <div className="flex flex-col gap-3 lg:flex-row">

                  <input
                    type="text"
                    value={normalizationSearch}
                    onChange={(event) => setNormalizationSearch(event.target.value)}
                    placeholder="Search filename, raw log, message, timestamp..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                  />

                  <select
                    value={normalizationSeverity}
                    onChange={(event) => setNormalizationSeverity(event.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option value="All">All Severities</option>
                    <option value="INFO">INFO</option>
                    <option value="WARNING">WARNING</option>
                    <option value="ERROR">ERROR</option>
                    <option value="DEBUG">DEBUG</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="UNKNOWN">UNKNOWN</option>
                  </select>

                  <select
                    value={normalizationStatus}
                    onChange={(event) => setNormalizationStatus(event.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option value="All">All Statuses</option>
                    <option value="success">Success</option>
                    <option value="partial">Partial</option>
                    <option value="unknown">Unknown</option>
                  </select>

                </div>
              </div>

              {/* Raw vs Normalized Records */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Raw vs. Normalized Records
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Select any record to inspect its complete normalized structure.
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {filteredNormalizationRows.length} Records
                  </span>
                </div>

                {loadingEvents ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      Loading normalization records...
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Retrieving processed log data.
                    </p>
                  </div>
                ) : filteredNormalizationRows.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="font-semibold text-slate-700">
                      No matching records found
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Try adjusting your filters or upload a supported log file.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">

                    <table className="w-full min-w-[1000px] text-left text-sm">

                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <th className="px-5 py-4 font-semibold">ID / File</th>
                          <th className="px-5 py-4 font-semibold">Original Record</th>
                          <th className="px-5 py-4 font-semibold">Normalized Message</th>
                          <th className="px-5 py-4 font-semibold">Severity</th>
                          <th className="px-5 py-4 font-semibold">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">

                        {filteredNormalizationRows.map((record) => (
                          <tr
                            key={record.id}
                            onClick={() =>
                              setSelectedNormalizationRecord(
                                selectedNormalizationRecord?.id === record.id
                                  ? null
                                  : record
                              )
                            }
                            className={`cursor-pointer transition hover:bg-blue-50/50 ${selectedNormalizationRecord?.id === record.id
                              ? "bg-blue-50"
                              : ""
                              }`}
                          >

                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-800">
                                #{record.id}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {record.filename || "Unknown file"}
                              </p>
                            </td>

                            <td className="max-w-xs break-words px-5 py-4 text-slate-600">
                              {record.raw_record || "Not available"}
                            </td>

                            <td className="max-w-xs break-words px-5 py-4 text-slate-700">
                              {record.normalizedMessage || "Not available"}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${record.normalizedSeverity === "ERROR" ||
                                  record.normalizedSeverity === "CRITICAL"
                                  ? "bg-red-50 text-red-700"
                                  : record.normalizedSeverity === "WARNING"
                                    ? "bg-amber-50 text-amber-700"
                                    : record.normalizedSeverity === "INFO"
                                      ? "bg-blue-50 text-blue-700"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                              >
                                {record.normalizedSeverity || "UNKNOWN"}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${record.normalizedStatus === "success"
                                  ? "bg-green-50 text-green-700"
                                  : record.normalizedStatus === "partial"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-600"
                                  }`}
                              >
                                {record.normalizedStatus || "unknown"}
                              </span>
                            </td>

                          </tr>
                        ))}

                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Selected Record Details */}
              {selectedNormalizationRecord && (
                <div className="space-y-5 rounded-xl border border-blue-100 bg-white p-5 shadow-sm">

                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">
                        Record #{selectedNormalizationRecord.id} Details
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Original input and normalized output
                      </p>
                    </div>

                    <button
                      onClick={() => setSelectedNormalizationRecord(null)}
                      className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                    >
                      Close Details
                    </button>
                  </div>

                  {/* Original Record */}
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      <h4 className="text-sm font-semibold text-slate-700">
                        Original Raw Record
                      </h4>
                    </div>

                    <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                      {selectedNormalizationRecord.raw_record || "Not available"}
                    </pre>
                  </div>

                  {/* Normalized Output */}
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                      <h4 className="text-sm font-semibold text-slate-700">
                        Normalized Output
                      </h4>
                    </div>

                    <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-blue-100 bg-blue-50/40 p-4 text-xs leading-6 text-slate-700">
                      {JSON.stringify(
                        selectedNormalizationRecord.normalized,
                        null,
                        2
                      )}
                    </pre>
                  </div>

                  <p className="text-xs text-slate-500">
                    Fields not present in the current parser output are not inferred;
                    they can be added when the normalizer is expanded.
                  </p>

                </div>
              )}

            </div>
          )}




          {/* Footer */}
          <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            LOGSYRA · Universal Log Pre-processing Framework
            <br />
            Local Development Environment
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
