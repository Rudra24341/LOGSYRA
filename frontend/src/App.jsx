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
    },
    {
      title: "Processed Records",
      value: stats.processed_records,
      icon: Database,
    },
    {
      title: "Successful Records",
      value: stats.successful_records,
      icon: CheckCircle,
    },
    {
      title: "Partial Records",
      value: stats.partial_records,
      icon: AlertCircle,
    },
    {
      title: "Failed Records",
      value: stats.failed_records,
      icon: XCircle,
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

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}


      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-slate-100 shadow-sm transition-all duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-slate-200 px-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200">
                <Activity size={21} strokeWidth={2.5} />
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                LOG<span className="text-blue-600">SYRA</span>
              </h1>
            </div>

            <p className="mt-1 ml-11 text-[11px] font-medium tracking-wide text-slate-400">
              UNIVERSAL LOG FRAMEWORK
            </p>
          </div>

          <button
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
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
                    ? "bg-blue-50 text-blue-700 shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-600" />
                  )}

                  <Icon
                    size={19}
                    strokeWidth={active ? 2.3 : 1.8}
                    className={`transition-colors ${active
                      ? "text-blue-600"
                      : "text-slate-400 group-hover:text-slate-700"
                      }`}
                  />

                  <span>{item.name}</span>

                  {active && (
                    <ChevronRight
                      size={16}
                      className="ml-auto text-blue-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar */}
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 transition hover:bg-blue-50">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
                <ShieldCheck size={18} />
              </div>

              <span className="text-sm font-semibold text-slate-800">
                Local Processing
              </span>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-500">
              LOGSYRA processes and stores data locally on your system.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-semibold text-emerald-700">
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

                  return (
                    <div
                      key={stat.title}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-500">
                          {stat.title}
                        </p>

                        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                          <Icon size={19} />
                        </div>
                      </div>

                      <h3 className="mt-5 text-3xl font-bold">
                        {stat.value}
                      </h3>

                      <p className="mt-2 text-xs text-slate-400">
                        {stat.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Dashboard Sections */}
              <div className="mt-7 grid gap-6 xl:grid-cols-3">


                {/* Processing Activity */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800">
                        Processing Activity
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Overview of processed log events
                      </p>
                    </div>

                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                      <Activity size={19} />
                    </div>
                  </div>

                  <div className="flex min-h-64 flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50">
                      <Activity size={29} className="text-blue-500" />
                    </div>

                    <h4 className="mt-4 text-2xl font-bold text-slate-800">
                      {events.length}
                    </h4>

                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {events.length === 1 ? "Event Retrieved" : "Events Retrieved"}
                    </p>

                    <p className="mt-2 max-w-sm text-xs leading-5 text-slate-400">
                      {events.length > 0
                        ? "Your processed log events are available in LOGSYRA."
                        : "Upload a log file to start viewing your processed events here."}
                    </p>
                  </div>
                </div>



                {/* Format Distribution */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800">
                        Log Format Distribution
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Overview of uploaded file formats
                      </p>
                    </div>

                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                      <FileText size={19} />
                    </div>
                  </div>

                  <div className="flex min-h-64 flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
                      <Database size={28} className="text-slate-300" />
                    </div>

                    <h4 className="mt-4 text-sm font-semibold text-slate-700">
                      No format data available
                    </h4>

                    <p className="mt-2 max-w-52 text-xs leading-5 text-slate-400">
                      Upload your log files to view their format distribution here.
                    </p>
                  </div>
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
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">Processed Events</h2>
                  <p className="mt-2 text-sm text-slate-500">
                    View and manage all normalized log events.
                  </p>
                </div>

                <button
                  onClick={exportEventsToCSV}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Export CSV
                </button>
              </div>
              <div className="mb-5">
                <input
                  type="text"
                  placeholder="Search by filename or log message..."
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="mb-5 flex flex-wrap gap-3">
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm"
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
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm"
                >
                  <option value="All">All Statuses</option>
                  <option value="success">Success</option>
                  <option value="partial">Partial</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="px-4 py-3">Filename</th>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Severity</th>
                      <th className="px-4 py-3">Message</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {events
                      .filter((event) => {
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
                      })
                      .map((event) => (
                        <tr key={event.id} className="border-b border-slate-100">
                          <td className="px-4 py-3">{event.filename}</td>
                          <td className="px-4 py-3">
                            {event.timestamp || "Unknown"}
                          </td>
                          <td className="px-4 py-3">{event.severity}</td>
                          <td className="px-4 py-3">
                            {event.message || event.raw_record}
                          </td>
                          <td className="px-4 py-3">{event.processing_status}</td>
                        </tr>
                      ))}

                    {events.length === 0 && (
                      <tr>
                        <td colSpan="5" className="px-4 py-6 text-center text-slate-500">
                          No processed events found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}



          {/* INTEGRITY VERIFICATION PAGE */}
          {activePage === "Integrity Verification" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">Integrity Verification</h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Verify stored log records using SHA-256.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={exportIntegrityReport}
                    disabled={integrityData.results.length === 0}
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export Report
                  </button>

                  <button
                    onClick={handleIntegrityCheck}
                    disabled={integrityLoading}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {integrityLoading ? "Verifying..." : "Run Verification"}
                  </button>
                </div>
              </div>

              {integrityError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {integrityError}
                </div>
              )}

              {/* SUMMARY CARDS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Total Records</p>
                  <h3 className="mt-2 text-3xl font-bold">
                    {integrityData.total_records}
                  </h3>
                </div>

                <div className="rounded-xl border border-green-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Verified Records</p>
                  <h3 className="mt-2 text-3xl font-bold text-green-600">
                    {integrityData.verified_records}
                  </h3>
                </div>

                <div className="rounded-xl border border-red-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Integrity Mismatches</p>
                  <h3 className="mt-2 text-3xl font-bold text-red-600">
                    {integrityData.mismatched_records}
                  </h3>
                </div>
              </div>

              {/* VERIFICATION RESULTS TABLE */}
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="mb-5">
                  <h3 className="text-lg font-semibold">Verification Results</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Select a record to inspect its SHA-256 hashes.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50">
                      <tr>
                        <th className="px-4 py-3">Record ID</th>
                        <th className="px-4 py-3">Raw Log Record</th>
                        <th className="px-4 py-3">SHA-256 Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {integrityData.results.map((record) => (
                        <tr
                          key={record.id}
                          onClick={() =>
                            setSelectedIntegrityRecord(
                              selectedIntegrityRecord?.id === record.id ? null : record
                            )
                          }
                          className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${selectedIntegrityRecord?.id === record.id ? "bg-blue-50" : ""
                            }`}
                        >
                          <td className="px-4 py-3">{record.id}</td>

                          <td className="max-w-md break-words px-4 py-3">
                            {record.raw_record}
                          </td>

                          <td className="px-4 py-3">
                            {record.status === "Verified" ? (
                              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                                Verified
                              </span>
                            ) : (
                              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                                Integrity Mismatch
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {integrityData.results.length === 0 && (
                        <tr>
                          <td colSpan="3" className="px-4 py-8 text-center text-slate-500">
                            Click Run Verification to check your records.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SELECTED RECORD DETAILS */}
              {selectedIntegrityRecord && (
                <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">
                        Record #{selectedIntegrityRecord.id} Details
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        SHA-256 integrity comparison
                      </p>
                    </div>

                    <button
                      onClick={() => setSelectedIntegrityRecord(null)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      Close
                    </button>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Original Log Record
                    </p>
                    <div className="break-words rounded-lg bg-slate-50 p-4 text-sm">
                      {selectedIntegrityRecord.raw_record}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Stored SHA-256 Hash
                    </p>
                    <div className="break-all rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
                      {selectedIntegrityRecord.stored_hash}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Calculated SHA-256 Hash
                    </p>
                    <div className="break-all rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs">
                      {selectedIntegrityRecord.current_hash}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
                    <span className="text-sm font-medium">Verification Result</span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${selectedIntegrityRecord.status === "Verified"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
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
              <div>
                <h2 className="text-xl font-semibold">Upload History</h2>
                <p className="mt-2 text-sm text-slate-500">
                  View and track all previously uploaded log files.
                </p>
              </div>

              {historyError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {historyError}
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">Uploaded Files</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {uploadHistory.length} files found
                    </p>
                  </div>


                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleHistoryLoad}
                      disabled={historyLoading || resetLoading}
                      className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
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
                      className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw size={16} />
                      {resetLoading ? "Resetting..." : "Reset Demo Database"}
                    </button>
                  </div>

                </div>

                {reprocessMessage && (
                  <div
                    className={`mt-4 rounded-lg p-3 text-sm font-medium ${reprocessMessage.startsWith("Error")
                      ? "bg-red-50 text-red-700"
                      : "bg-green-50 text-green-700"
                      }`}
                  >
                    {reprocessMessage}
                  </div>
                )}
                {deleteMessage && (
                  <div
                    className={`mt-4 rounded-lg p-3 text-sm font-medium ${deleteMessage.startsWith("Error")
                      ? "bg-red-50 text-red-700"
                      : "bg-green-50 text-green-700"
                      }`}
                  >
                    {deleteMessage}
                  </div>
                )}

                {resetMessage && (
                  <div
                    className={`mt-4 rounded-lg p-3 text-sm font-medium ${resetMessage.startsWith("Error")
                      ? "bg-red-50 text-red-700"
                      : "bg-green-50 text-green-700"
                      }`}
                  >
                    {resetMessage}
                  </div>
                )}


                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50">
                      <tr>
                        <th className="px-4 py-3">Filename</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Total Records</th>
                        <th className="px-4 py-3">Successful</th>
                        <th className="px-4 py-3">Failed</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Upload Date</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {uploadHistory.map((file) => (
                        <tr
                          key={file.id}
                          className="border-b border-slate-100 hover:bg-slate-50"
                        >
                          <td className="px-4 py-3 font-medium text-slate-800">
                            {file.filename}
                          </td>

                          <td className="px-4 py-3 uppercase">
                            {file.file_type}
                          </td>

                          <td className="px-4 py-3">
                            {file.total_records}
                          </td>

                          <td className="px-4 py-3 text-green-600">
                            {file.successful_records}
                          </td>

                          <td className="px-4 py-3 text-red-600">
                            {file.failed_records}
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${file.processing_status === "processed"
                                ? "bg-green-100 text-green-700"
                                : "bg-amber-100 text-amber-700"
                                }`}
                            >
                              {file.processing_status}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                            {file.upload_timestamp}
                          </td>


                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">

                              {file.processing_status !== "processed" && (
                                <button
                                  onClick={() => handleReprocess(file.id)}
                                  disabled={reprocessingId !== null || deletingId !== null}
                                  className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {reprocessingId === file.id
                                    ? "Processing..."
                                    : "Reprocess"}
                                </button>
                              )}

                              {file.processing_status === "processed" && (
                                <span className="text-xs font-medium text-green-600">
                                  Completed
                                </span>
                              )}

                              <button
                                onClick={() => handleDelete(file.id, file.filename)}
                                disabled={deletingId !== null || reprocessingId !== null}
                                title="Delete uploaded file"
                                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 size={14} />
                                {deletingId === file.id ? "Deleting..." : "Delete"}
                              </button>

                            </div>
                          </td>

                        </tr>
                      ))}

                      {uploadHistory.length === 0 && !historyLoading && (
                        <tr>
                          <td
                            colSpan="8"
                            className="px-4 py-8 text-center text-slate-500"
                          >
                            No upload history found. Click Refresh History.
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
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">Normalization Workspace</h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Compare original log records with the normalized data returned by the LOGSYRA processor.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={exportNormalizationCSV}
                    disabled={filteredNormalizationRows.length === 0}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export CSV
                  </button>

                  <button
                    onClick={exportNormalizationJSON}
                    disabled={filteredNormalizationRows.length === 0}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Export Filtered JSON
                  </button>

                  <button
                    onClick={downloadUniversalJSON}
                    className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Download Universal JSON
                  </button>
                </div>

              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Records Retrieved</p>
                  <h3 className="mt-2 text-3xl font-bold">{normalizationRows.length}</h3>
                </div>
                <div className="rounded-xl border border-green-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Successfully Normalized</p>
                  <h3 className="mt-2 text-3xl font-bold text-green-600">
                    {normalizationRows.filter((record) => record.normalizedStatus === "success").length}
                  </h3>
                </div>
                <div className="rounded-xl border border-amber-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Partial Records</p>
                  <h3 className="mt-2 text-3xl font-bold text-amber-600">
                    {normalizationRows.filter((record) => record.normalizedStatus === "partial").length}
                  </h3>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-sm text-slate-500">Filtered Results</p>
                  <h3 className="mt-2 text-3xl font-bold">{filteredNormalizationRows.length}</h3>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-col gap-3 lg:flex-row">
                  <input
                    type="text"
                    value={normalizationSearch}
                    onChange={(event) => setNormalizationSearch(event.target.value)}
                    placeholder="Search filename, raw log, message, timestamp..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                  <select
                    value={normalizationSeverity}
                    onChange={(event) => setNormalizationSeverity(event.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm"
                  >
                    <option value="All">All severities</option>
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
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm"
                  >
                    <option value="All">All statuses</option>
                    <option value="success">Success</option>
                    <option value="partial">Partial</option>
                    <option value="unknown">Unknown</option>
                  </select>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h3 className="font-semibold">Raw vs. Normalized Records</h3>
                  <p className="mt-1 text-xs text-slate-500">Select a row to inspect the normalized fields.</p>
                </div>
                {loadingEvents ? (
                  <div className="p-10 text-center text-sm text-slate-500">Loading normalization records...</div>
                ) : filteredNormalizationRows.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No matching records found. Upload and process a supported log file first.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">ID / File</th>
                          <th className="px-4 py-3">Original Record</th>
                          <th className="px-4 py-3">Normalized Message</th>
                          <th className="px-4 py-3">Severity</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredNormalizationRows.map((record) => (
                          <tr
                            key={record.id}
                            onClick={() => setSelectedNormalizationRecord(
                              selectedNormalizationRecord?.id === record.id ? null : record
                            )}
                            className={`cursor-pointer hover:bg-blue-50/50 ${selectedNormalizationRecord?.id === record.id ? "bg-blue-50" : ""}`}
                          >
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-800">#{record.id}</p>
                              <p className="mt-1 text-xs text-slate-500">{record.filename || "Unknown file"}</p>
                            </td>
                            <td className="max-w-xs break-words px-4 py-3 text-slate-600">{record.raw_record || "Not available"}</td>
                            <td className="max-w-xs break-words px-4 py-3 text-slate-700">{record.normalizedMessage}</td>
                            <td className="px-4 py-3">
                              <span className={`rounded-md px-2 py-1 text-xs font-semibold ${record.normalizedSeverity === "ERROR" || record.normalizedSeverity === "CRITICAL" ? "bg-red-50 text-red-700" : record.normalizedSeverity === "WARNING" ? "bg-amber-50 text-amber-700" : "bg-blue-50 text-blue-700"}`}>
                                {record.normalizedSeverity}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${record.normalizedStatus === "success" ? "bg-green-50 text-green-700" : record.normalizedStatus === "partial" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                                {record.normalizedStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedNormalizationRecord && (
                <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">Record #{selectedNormalizationRecord.id} Details</h3>
                      <p className="mt-1 text-sm text-slate-500">Original input and normalized output</p>
                    </div>
                    <button
                      onClick={() => setSelectedNormalizationRecord(null)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      Close
                    </button>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">Original Raw Record</p>
                    <pre className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-sm text-slate-700">{selectedNormalizationRecord.raw_record || "Not available"}</pre>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">Normalized Output</p>
                    <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">{JSON.stringify(selectedNormalizationRecord.normalized, null, 2)}</pre>
                  </div>
                  <p className="text-xs text-slate-500">
                    Fields not present in the current parser output are not inferred; they can be added when the normalizer is expanded.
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
