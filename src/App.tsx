import { ChangeEvent, DragEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { parseCsvFile, parseCsvFromUrl } from "./lib/csv";
import { crmFieldOptions, fieldDefinitions } from "./lib/crmSchema";
import { exportCleanCsv, exportJson } from "./lib/exporters";
import { buildSummary } from "./lib/processor";
import type { CsvRow, MappingSuggestion, ProcessedLead, ReviewState } from "./types";

type Tab = "upload" | "preview" | "mapping" | "leads" | "skipped";
type ProgressState = { label: string; percent: number; detail: string };
type ThemeMode = "light" | "dark";

const samples = [
  {
    name: "Facebook leads",
    url: "/samples/facebook-leads.csv",
    description: "Clean campaign export with one empty bad row",
  },
  {
    name: "Real estate portal",
    url: "/samples/real-estate-portal.csv",
    description: "Mixed portal labels and invalid contact data",
  },
  {
    name: "Old CRM export",
    url: "/samples/old-crm-export.csv",
    description: "Legacy field names and missing contacts",
  },
  {
    name: "Challenge stress test",
    url: "/samples/groweasy-challenge-stress-test.csv",
    description: "Full schema, invalid rows, duplicates, and enum edge cases",
  },
  {
    name: "Large stress test",
    url: "/samples/groweasy-large-stress-test.csv",
    description: "250 generated rows for scale, validation, and mapping checks",
  },
];

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "upload", label: "Upload" },
  { id: "preview", label: "Raw Preview" },
  { id: "mapping", label: "AI Mapping" },
  { id: "leads", label: "Parsed Leads" },
  { id: "skipped", label: "Skipped Rows" },
];

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function stateIcon(state: ReviewState) {
  if (state === "Imported") return <CheckCircle2 size={16} />;
  if (state === "Needs Review") return <AlertTriangle size={16} />;
  return <XCircle size={16} />;
}

function confidenceClass(value: number) {
  if (value >= 80) return "good";
  if (value >= 55) return "warn";
  return "bad";
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "light";
    return (window.localStorage.getItem("groweasy-theme") as ThemeMode | null) ?? "light";
  });
  const [activeTab, setActiveTab] = useState<Tab>("upload");
  const [fileName, setFileName] = useState("No file selected");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sampleUrl, setSampleUrl] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [mappings, setMappings] = useState<MappingSuggestion[]>([]);
  const [processedRecords, setProcessedRecords] = useState<ProcessedLead[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReviewState | "All">("All");
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [parseProgress, setParseProgress] = useState<ProgressState | null>(null);
  const [importProgress, setImportProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState("");

  const summary = useMemo(() => buildSummary(processedRecords), [processedRecords]);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    return processedRecords.filter((record) => {
      const matchesStatus = statusFilter === "All" || record.state === statusFilter;
      const values = Object.values(record.lead).join(" ").toLowerCase();
      return matchesStatus && (!normalizedQuery || values.includes(normalizedQuery));
    });
  }, [processedRecords, query, statusFilter]);

  const skippedRecords = processedRecords.filter((record) => record.state === "Skipped");
  const isBusy = isLoading || isImporting;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("groweasy-theme", theme);
  }, [theme]);

  async function loadParsedData(
    name: string,
    data: { rows: CsvRow[]; headers: string[] },
    source: { file?: File; url?: string } = {},
  ) {
    setFileName(name);
    setSelectedFile(source.file ?? null);
    setSampleUrl(source.url ?? "");
    setRows(data.rows);
    setHeaders(data.headers);
    setMappings([]);
    setProcessedRecords([]);
    setError("");
    setActiveTab("preview");
  }

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;

    setIsLoading(true);
    setParseProgress({ label: "Incremental CSV parsing", percent: 0, detail: "Starting parser" });
    try {
      await loadParsedData(
        file.name,
        await parseCsvFile(file, (percent, rowsParsed) => {
          setParseProgress({
            label: "Incremental CSV parsing",
            percent,
            detail: `${rowsParsed} rows parsed`,
          });
        }),
        { file },
      );
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : "Unable to parse CSV file.");
    } finally {
      setIsLoading(false);
      setTimeout(() => setParseProgress(null), 700);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    await handleFileUpload(event.target.files?.[0]);
  }

  async function handleSample(url: string, name: string) {
    setIsLoading(true);
    setParseProgress({ label: "Incremental CSV parsing", percent: 0, detail: "Loading sample" });
    try {
      await loadParsedData(
        name,
        await parseCsvFromUrl(url, (percent, rowsParsed) => {
          setParseProgress({
            label: "Incremental CSV parsing",
            percent,
            detail: `${rowsParsed} rows parsed`,
          });
        }),
        { url },
      );
    } catch (sampleError) {
      setError(sampleError instanceof Error ? sampleError.message : "Unable to load sample file.");
    } finally {
      setIsLoading(false);
      setTimeout(() => setParseProgress(null), 700);
    }
  }

  function updateMapping(index: number, targetField: MappingSuggestion["targetField"]) {
    setMappings((current) =>
      current.map((mapping, mappingIndex) =>
        mappingIndex === index
          ? {
              ...mapping,
              targetField,
              confidence: targetField ? mapping.confidence : "Low",
              reason: targetField ? "Manually reviewed by user." : "Column excluded by user.",
            }
          : mapping,
      ),
    );
  }

  async function getImportFile() {
    if (selectedFile) return selectedFile;
    if (!sampleUrl) return null;

    const response = await fetch(sampleUrl);
    const blob = await response.blob();
    return new File([blob], `${fileName.toLowerCase().replace(/\s+/g, "-")}.csv`, { type: "text/csv" });
  }

  async function confirmImport(nextMappings = mappings) {
    const file = await getImportFile();
    if (!file) {
      setError("Upload a CSV or load a sample before confirming import.");
      return;
    }

    setIsImporting(true);
    setImportProgress({ label: "AI batch processing", percent: 10, detail: "Uploading CSV to backend" });
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      if (nextMappings.length) {
        formData.append("mappings", JSON.stringify(nextMappings));
      }

      setImportProgress({ label: "AI batch processing", percent: 35, detail: "Running mapping and validation batches" });
      const response = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });
      setImportProgress({ label: "AI batch processing", percent: 75, detail: "Collecting batch results" });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Import failed.");
      }

      setMappings(payload.mappings);
      setProcessedRecords(payload.records);
      setImportProgress({
        label: "AI batch processing",
        percent: 100,
        detail: `${payload.meta.batches} batches complete, ${payload.meta.retries} retries used`,
      });
      setActiveTab("leads");
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Import failed.");
    } finally {
      setIsImporting(false);
      setTimeout(() => setImportProgress(null), 900);
    }
  }

  function resetDemo() {
    setFileName("No file selected");
    setSelectedFile(null);
    setSampleUrl("");
    setHeaders([]);
    setRows([]);
    setMappings([]);
    setProcessedRecords([]);
    setQuery("");
    setStatusFilter("All");
    setError("");
    setParseProgress(null);
    setImportProgress(null);
    setActiveTab("upload");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">GrowEasy AI Assessment</p>
          <h1>CRM Lead Import Studio</h1>
          <p className="hero-copy">
            Upload messy CSV exports, preview AI-suggested field mappings, validate each row, and export clean
            GrowEasy-ready leads.
          </p>
        </div>
        <div className="hero-actions">
          <ThemeToggle theme={theme} onToggle={() => setTheme((current) => (current === "light" ? "dark" : "light"))} />
          <button className="secondary-button icon-button" disabled={isBusy} onClick={resetDemo} type="button">
            <RefreshCw size={18} />
            Reset
          </button>
          <button
            className="primary-button icon-button"
            disabled={isBusy}
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            <UploadCloud size={18} />
            Upload CSV
          </button>
          <input ref={fileInputRef} hidden accept=".csv,text/csv" type="file" onChange={handleFileChange} />
        </div>
      </section>

      <section className="summary-grid" aria-label="Import summary">
        <MetricCard icon={<FileSpreadsheet />} label="Rows" value={summary.totalRows} />
        <MetricCard icon={<CheckCircle2 />} label="Imported" value={summary.imported} tone="good" />
        <MetricCard icon={<AlertTriangle />} label="Review" value={summary.needsReview} tone="warn" />
        <MetricCard icon={<XCircle />} label="Skipped" value={summary.skipped} tone="bad" />
        <MetricCard icon={<ShieldCheck />} label="Confidence" value={`${summary.confidence}%`} />
      </section>

      <section className="workspace">
        <aside className="sidebar">
          <div className="file-panel">
            <span>Current file</span>
            <strong>{fileName}</strong>
            <small>{rows.length ? `${headers.length} columns detected` : "Load a CSV or sample to begin"}</small>
          </div>

          <nav className="tabs" aria-label="Import workflow">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={classNames("tab-button", activeTab === tab.id && "active")}
                onClick={() => setActiveTab(tab.id)}
                type="button"
              >
                {tab.label}
                <ChevronRight size={16} />
              </button>
            ))}
          </nav>

          <div className="insight-panel">
            <Bot size={20} />
            <div>
              <strong>AI mapping strategy</strong>
              <p>Headers and sample values are scored first, then every row is validated before import.</p>
            </div>
          </div>
        </aside>

        <section className="content-panel">
          {error && (
            <div className="error-banner">
              <span>{error}</span>
              {rows.length > 0 && (
                <button className="secondary-button icon-button" onClick={() => confirmImport(mappings)} type="button">
                  <RefreshCw size={16} />
                  Retry
                </button>
              )}
            </div>
          )}
          {parseProgress && <ProgressBanner progress={parseProgress} />}
          {importProgress && <ProgressBanner progress={importProgress} />}
          {activeTab === "upload" && (
            <UploadView
              onUpload={() => fileInputRef.current?.click()}
              onSample={handleSample}
              onFile={handleFileUpload}
            />
          )}
          {activeTab === "preview" && <PreviewView headers={headers} rows={rows} onConfirm={() => confirmImport()} />}
          {activeTab === "mapping" && (
            <MappingView mappings={mappings} onChange={updateMapping} reprocess={() => confirmImport(mappings)} />
          )}
          {activeTab === "leads" && (
            <LeadsView
              records={filteredRecords}
              allRecords={processedRecords}
              query={query}
              statusFilter={statusFilter}
              onQuery={setQuery}
              onStatus={setStatusFilter}
            />
          )}
          {activeTab === "skipped" && <SkippedView records={skippedRecords} />}
        </section>
      </section>

      <section className="footer-actions">
        <div>
          <strong>Most common issue</strong>
          <span>{summary.commonIssue}</span>
        </div>
        <div className="button-row">
          <button className="secondary-button icon-button" disabled={!processedRecords.length} onClick={() => exportJson(processedRecords)} type="button">
            <Download size={18} />
            JSON
          </button>
          <button className="primary-button icon-button" disabled={!processedRecords.length} onClick={() => exportCleanCsv(processedRecords)} type="button">
            <Download size={18} />
            Clean CSV
          </button>
        </div>
      </section>
    </main>
  );
}

function MetricCard({ icon, label, value, tone }: { icon: ReactNode; label: string; value: string | number; tone?: string }) {
  return (
    <article className={classNames("metric-card", tone)}>
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function ThemeToggle({ theme, onToggle }: { theme: ThemeMode; onToggle: () => void }) {
  const isDark = theme === "dark";

  return (
    <button
      className={classNames("theme-toggle", isDark && "dark")}
      type="button"
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-pressed={isDark}
      onClick={onToggle}
    >
      <span className="theme-sky">
        <Sun className="theme-sun" size={17} />
        <span className="theme-stars" aria-hidden="true">
          <Sparkles size={11} />
          <Sparkles size={8} />
          <Sparkles size={6} />
        </span>
        <Moon className="theme-moon" size={16} />
      </span>
      <span className="theme-thumb" />
      <span className="theme-label">{isDark ? "Night" : "Light"}</span>
    </button>
  );
}

function ProgressBanner({ progress }: { progress: ProgressState }) {
  return (
    <div className="progress-banner" role="status" aria-live="polite">
      <div>
        <strong>{progress.label}</strong>
        <span>{progress.detail}</span>
      </div>
      <div className="progress-track" aria-label={`${progress.percent}% complete`}>
        <span style={{ width: `${progress.percent}%` }} />
      </div>
    </div>
  );
}

function UploadView({
  onUpload,
  onSample,
  onFile,
}: {
  onUpload: () => void;
  onSample: (url: string, name: string) => void;
  onFile: (file: File | undefined) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    onFile(event.dataTransfer.files[0]);
  }

  return (
    <div className="view-stack">
      <div
        className={classNames("drop-zone", isDragging && "dragging")}
        onClick={onUpload}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
      >
        <UploadCloud size={40} />
        <h2>Drop a CSV export here</h2>
        <p>Drag a file onto this zone or choose one manually. The preview parser streams rows in chunks before backend import.</p>
        <button className="primary-button" type="button">Choose file</button>
      </div>

      <div>
        <div className="section-heading">
          <h3>Sample files</h3>
          <span>Instant demo data</span>
        </div>
        <div className="sample-grid">
          {samples.map((sample) => (
            <button key={sample.url} className="sample-card" onClick={() => onSample(sample.url, sample.name)} type="button">
              <FileSpreadsheet size={22} />
              <strong>{sample.name}</strong>
              <span>{sample.description}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PreviewView({ headers, rows, onConfirm }: { headers: string[]; rows: CsvRow[]; onConfirm: () => void }) {
  if (!rows.length) return <EmptyState title="No CSV loaded" body="Upload a file or load a sample to preview rows." />;

  return (
    <div className="view-stack">
      <div className="section-heading">
        <div>
          <h2>Raw CSV Preview</h2>
          <span>{rows.length} rows detected. AI extraction has not run yet.</span>
        </div>
        <button className="primary-button icon-button" onClick={onConfirm} type="button">
          <Bot size={18} />
          Confirm Import
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, 50).map((row, index) => (
              <tr key={`${index}-${headers[0]}`}>
                {headers.map((header) => <td key={header}>{row[header]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MappingView({
  mappings,
  onChange,
  reprocess,
}: {
  mappings: MappingSuggestion[];
  onChange: (index: number, targetField: MappingSuggestion["targetField"]) => void;
  reprocess: () => void;
}) {
  if (!mappings.length) return <EmptyState title="No mappings yet" body="Confirm import from the preview screen to call the backend API." />;

  return (
    <div className="view-stack">
      <div className="section-heading">
        <div>
          <h2>AI Mapping Review</h2>
          <span>Confirm or override each suggested CRM field before import</span>
        </div>
        <button className="secondary-button icon-button" onClick={reprocess} type="button">
          <Bot size={18} />
          Reprocess
        </button>
      </div>

      <div className="mapping-list">
        {mappings.map((mapping, index) => (
          <article className="mapping-row" key={mapping.sourceColumn}>
            <div>
              <strong>{mapping.sourceColumn}</strong>
              <p>{mapping.reason}</p>
            </div>
            <span className={classNames("confidence-pill", mapping.confidence.toLowerCase())}>
              {mapping.confidence} {mapping.score ? `${Math.round(mapping.score * 100)}%` : ""}
            </span>
            <select value={mapping.targetField} onChange={(event) => onChange(index, event.target.value as MappingSuggestion["targetField"])}>
              {crmFieldOptions.map((option) => (
                <option key={option.value || "empty"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </article>
        ))}
      </div>

      <div className="schema-grid">
        {fieldDefinitions.map((definition) => (
          <div key={definition.field} className="schema-item">
            <strong>{definition.label}</strong>
            <span>{definition.description}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LeadsView({
  records,
  allRecords,
  query,
  statusFilter,
  onQuery,
  onStatus,
}: {
  records: ProcessedLead[];
  allRecords: ProcessedLead[];
  query: string;
  statusFilter: ReviewState | "All";
  onQuery: (value: string) => void;
  onStatus: (value: ReviewState | "All") => void;
}) {
  const [scrollTop, setScrollTop] = useState(0);
  if (!allRecords.length) return <EmptyState title="No parsed leads" body="Load and map a CSV to see validated CRM records." />;

  const rowHeight = 56;
  const viewportHeight = 560;
  const overscan = 8;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const visibleRecords = records.slice(startIndex, startIndex + visibleCount);
  const topSpacer = startIndex * rowHeight;
  const bottomSpacer = Math.max(0, (records.length - startIndex - visibleRecords.length) * rowHeight);

  return (
    <div className="view-stack">
      <div className="toolbar">
        <label className="search-box">
          <Search size={17} />
          <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search parsed leads" />
        </label>
        <select value={statusFilter} onChange={(event) => onStatus(event.target.value as ReviewState | "All")}>
          <option value="All">All states</option>
          <option value="Imported">Imported</option>
          <option value="Needs Review">Needs Review</option>
          <option value="Skipped">Skipped</option>
        </select>
      </div>

      <div className="table-wrap virtual-table" onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}>
        <table>
          <thead>
            <tr>
              <th>State</th>
              <th>Confidence</th>
              <th>Name</th>
              <th>Email</th>
              <th>Mobile</th>
              <th>Company / Project</th>
              <th>City</th>
              <th>Status</th>
              <th>Issues</th>
            </tr>
          </thead>
          <tbody>
            {topSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={9} style={{ height: topSpacer, padding: 0 }} />
              </tr>
            )}
            {visibleRecords.map((record) => (
              <tr key={record.id}>
                <td>
                  <span className={classNames("state-pill", record.state.toLowerCase().replace(" ", "-"))}>
                    {stateIcon(record.state)}
                    {record.state}
                  </span>
                </td>
                <td>
                  <span className={classNames("score-pill", confidenceClass(record.confidence))}>{record.confidence}%</span>
                </td>
                <td>{record.lead.name || "-"}</td>
                <td>{record.lead.email || "-"}</td>
                <td>{record.lead.mobile_without_country_code ? `${record.lead.country_code} ${record.lead.mobile_without_country_code}` : "-"}</td>
                <td>{record.lead.company || "-"}</td>
                <td>{record.lead.city || "-"}</td>
                <td>{record.lead.crm_status || "-"}</td>
                <td>{record.issues.join("; ") || "None"}</td>
              </tr>
            ))}
            {bottomSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={9} style={{ height: bottomSpacer, padding: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <span className="table-note">Virtualized table: showing {visibleRecords.length} of {records.length} matching rows.</span>
    </div>
  );
}

function SkippedView({ records }: { records: ProcessedLead[] }) {
  if (!records.length) return <EmptyState title="No skipped rows" body="Every loaded row is importable or only needs review." />;

  return (
    <div className="view-stack">
      <div className="section-heading">
        <h2>Skipped Rows Inspector</h2>
        <span>{records.length} rows blocked from import</span>
      </div>
      <div className="skipped-list">
        {records.map((record) => (
          <article className="skipped-card" key={record.id}>
            <div>
              <strong>CSV row {record.rowNumber}</strong>
              <p>{record.issues.join("; ")}</p>
            </div>
            <pre>{JSON.stringify(record.original, null, 2)}</pre>
          </article>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty-state">
      <FileSpreadsheet size={34} />
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}

export default App;
