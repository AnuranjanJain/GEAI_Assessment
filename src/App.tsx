import { ChangeEvent, ReactNode, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { parseCsvFile, parseCsvFromUrl } from "./lib/csv";
import { crmFieldOptions, fieldDefinitions } from "./lib/crmSchema";
import { exportCleanCsv, exportJson } from "./lib/exporters";
import { suggestMappings } from "./lib/mapping";
import { buildSummary, processRows } from "./lib/processor";
import type { CsvRow, MappingSuggestion, ProcessedLead, ReviewState } from "./types";

type Tab = "upload" | "preview" | "mapping" | "leads" | "skipped";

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
  const [activeTab, setActiveTab] = useState<Tab>("upload");
  const [fileName, setFileName] = useState("No file selected");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [mappings, setMappings] = useState<MappingSuggestion[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReviewState | "All">("All");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const processedRecords = useMemo(() => processRows(rows, mappings), [rows, mappings]);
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

  async function loadParsedData(name: string, data: { rows: CsvRow[]; headers: string[] }) {
    setFileName(name);
    setRows(data.rows);
    setHeaders(data.headers);
    setMappings(suggestMappings(data.headers, data.rows));
    setError("");
    setActiveTab("preview");
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      await loadParsedData(file.name, await parseCsvFile(file));
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : "Unable to parse CSV file.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSample(url: string, name: string) {
    setIsLoading(true);
    try {
      await loadParsedData(name, await parseCsvFromUrl(url));
    } catch (sampleError) {
      setError(sampleError instanceof Error ? sampleError.message : "Unable to load sample file.");
    } finally {
      setIsLoading(false);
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

  function resetDemo() {
    setFileName("No file selected");
    setHeaders([]);
    setRows([]);
    setMappings([]);
    setQuery("");
    setStatusFilter("All");
    setError("");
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
          <button className="secondary-button icon-button" onClick={resetDemo} type="button">
            <RefreshCw size={18} />
            Reset
          </button>
          <button
            className="primary-button icon-button"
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
          {error && <div className="error-banner">{error}</div>}
          {isLoading && <div className="loading-banner">Processing CSV...</div>}
          {activeTab === "upload" && (
            <UploadView onUpload={() => fileInputRef.current?.click()} onSample={handleSample} />
          )}
          {activeTab === "preview" && <PreviewView headers={headers} rows={rows} />}
          {activeTab === "mapping" && (
            <MappingView mappings={mappings} onChange={updateMapping} regenerate={() => setMappings(suggestMappings(headers, rows))} />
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

function UploadView({
  onUpload,
  onSample,
}: {
  onUpload: () => void;
  onSample: (url: string, name: string) => void;
}) {
  return (
    <div className="view-stack">
      <div className="drop-zone" onClick={onUpload} role="button" tabIndex={0}>
        <UploadCloud size={40} />
        <h2>Upload a CSV export</h2>
        <p>Use any lead export with headers. The studio will infer mappings and validate rows before import.</p>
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

function PreviewView({ headers, rows }: { headers: string[]; rows: CsvRow[] }) {
  if (!rows.length) return <EmptyState title="No CSV loaded" body="Upload a file or load a sample to preview rows." />;

  return (
    <div className="view-stack">
      <div className="section-heading">
        <h2>Raw CSV Preview</h2>
        <span>{rows.length} rows detected</span>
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
  regenerate,
}: {
  mappings: MappingSuggestion[];
  onChange: (index: number, targetField: MappingSuggestion["targetField"]) => void;
  regenerate: () => void;
}) {
  if (!mappings.length) return <EmptyState title="No mappings yet" body="Load a CSV to generate AI mapping suggestions." />;

  return (
    <div className="view-stack">
      <div className="section-heading">
        <div>
          <h2>AI Mapping Review</h2>
          <span>Confirm or override each suggested CRM field before import</span>
        </div>
        <button className="secondary-button icon-button" onClick={regenerate} type="button">
          <Bot size={18} />
          Regenerate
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
  if (!allRecords.length) return <EmptyState title="No parsed leads" body="Load and map a CSV to see validated CRM records." />;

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

      <div className="table-wrap">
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
            {records.map((record) => (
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
                <td>{record.lead.mobile_without_country_code ? `${record.lead.mobile_country_code} ${record.lead.mobile_without_country_code}` : "-"}</td>
                <td>{record.lead.company || "-"}</td>
                <td>{record.lead.city || "-"}</td>
                <td>{record.lead.crm_status || "-"}</td>
                <td>{record.issues.join("; ") || "None"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
