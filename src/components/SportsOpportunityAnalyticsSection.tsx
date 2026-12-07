import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Download,
  Expand,
  ExternalLink,
  FileText,
  FlaskConical,
  Link2,
  Minimize2,
  RotateCcw,
  Trophy,
  Users,
} from 'lucide-react';
import {
  DEMO_ATHLETE_PROFILES,
  DEMO_COACHES_AND_ACADEMIES,
  DEMO_FACILITIES,
  DEMO_OPPORTUNITIES,
} from '../data/demoCatalog';
import type {
  AppRoute,
  AthleteProfile,
  CoachOrAcademy,
  Facility,
  Opportunity,
} from '../types/sportbridge';
import {
  ANALYTICS_PDF_REPORT_URL,
  computeDemoDatasetAnalytics,
  POWER_BI_EMBED_PLACEHOLDER,
  validatePowerBiEmbedUrl,
} from '../utils/demoAnalytics';
import {
  buildDemoDatasetCsvExport,
  DEMO_CSV_FILENAME,
  triggerDemoCsvDownload,
} from '../utils/demoCsvExport';

const POWER_BI_STORAGE_KEY = 'sportbridge_powerbi_embed_url';

interface SportsOpportunityAnalyticsSectionProps {
  demoCoaches?: CoachOrAcademy[];
  demoFacilities?: Facility[];
  demoOpportunities?: Opportunity[];
  demoAthleteProfiles?: AthleteProfile[];
  standalone?: boolean;
  onNavigate?: (route: AppRoute) => void;
}

export function SportsOpportunityAnalyticsSection({
  demoCoaches = DEMO_COACHES_AND_ACADEMIES,
  demoFacilities = DEMO_FACILITIES,
  demoOpportunities = DEMO_OPPORTUNITIES,
  demoAthleteProfiles = DEMO_ATHLETE_PROFILES,
  standalone = false,
  onNavigate,
}: SportsOpportunityAnalyticsSectionProps) {
  const analytics = useMemo(
    () =>
      computeDemoDatasetAnalytics({
        demoCoaches,
        demoFacilities,
        demoOpportunities,
        demoAthleteProfiles,
      }),
    [demoCoaches, demoFacilities, demoOpportunities, demoAthleteProfiles]
  );

  const csvExport = useMemo(
    () =>
      buildDemoDatasetCsvExport({
        demoCoaches,
        demoFacilities,
        demoOpportunities,
        demoAthleteProfiles,
      }),
    [demoCoaches, demoFacilities, demoOpportunities, demoAthleteProfiles]
  );

  const [exportStatusMessage, setExportStatusMessage] = useState<string>('');
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);

  const handleDownloadCsv = () => {
    triggerDemoCsvDownload(csvExport.csvContent);
    const summary = csvExport.categoryCounts
      .map((c) => `${c.category}: ${c.count}`)
      .join(' · ');
    setExportStatusMessage(
      `Downloaded ${DEMO_CSV_FILENAME} (${csvExport.totalRecords} DEMO DATA records across 8 categories — ${summary}).`
    );
  };

  const handleDownloadPdfReport = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const response = await fetch(ANALYTICS_PDF_REPORT_URL, { mode: 'cors' });
      if (!response.ok) throw new Error('PDF fetch failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'SportBridge_AI_Analytics.pdf';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      const fallback = document.createElement('a');
      fallback.href = ANALYTICS_PDF_REPORT_URL;
      fallback.target = '_blank';
      fallback.rel = 'noopener noreferrer';
      fallback.style.display = 'none';
      document.body.appendChild(fallback);
      fallback.click();
      document.body.removeChild(fallback);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const [categoryScope, setCategoryScope] = useState<'events' | 'dataset'>('events');
  const [locationScope, setLocationScope] = useState<
    'all' | 'opportunities' | 'football' | 'athletics'
  >('all');

  const envPowerBiUrl =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_POWER_BI_EMBED_URL === 'string'
      ? import.meta.env.VITE_POWER_BI_EMBED_URL.trim()
      : '';

  const [savedEmbedUrl, setSavedEmbedUrl] = useState<string>(() => {
    if (envPowerBiUrl) {
      const check = validatePowerBiEmbedUrl(envPowerBiUrl);
      if (check.valid && check.url) return check.url;
    }
    try {
      const stored = window.localStorage.getItem(POWER_BI_STORAGE_KEY) || '';
      if (stored) {
        const check = validatePowerBiEmbedUrl(stored);
        if (check.valid && check.url) return check.url;
      }
    } catch {
      // Ignore storage access errors
    }
    return '';
  });

  const [embedUrlInput, setEmbedUrlInput] = useState<string>(savedEmbedUrl);
  const [embedUrlError, setEmbedUrlError] = useState<string>('');
  const [showEmbedConfig, setShowEmbedConfig] = useState<boolean>(false);
  const [reportViewMode, setReportViewMode] = useState<'pdf' | 'embed'>('pdf');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  const activeCategoryRows =
    categoryScope === 'events'
      ? analytics.opportunityCategoryDistribution
      : analytics.datasetCategoryDistribution;

  const activeLocationRows = analytics.locationDistributionByScope[locationScope];
  const maxLocationCount = activeLocationRows[0]?.count || 1;
  const maxCategoryCount = activeCategoryRows[0]?.count || 1;

  const handleLoadPowerBiUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validatePowerBiEmbedUrl(embedUrlInput);
    if (!res.valid || !res.url) {
      setEmbedUrlError(res.error || 'Invalid Power BI URL.');
      return;
    }
    setEmbedUrlError('');
    setSavedEmbedUrl(res.url);
    setReportViewMode('embed');
    setShowEmbedConfig(false);
    try {
      window.localStorage.setItem(POWER_BI_STORAGE_KEY, res.url);
    } catch {
      // Ignore storage errors
    }
  };

  const handleResetPowerBiUrl = () => {
    setSavedEmbedUrl('');
    setEmbedUrlInput('');
    setEmbedUrlError('');
    setReportViewMode('pdf');
    setIsExpanded(false);
    setShowEmbedConfig(false);
    try {
      window.localStorage.removeItem(POWER_BI_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const content = (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-semibold text-[#047857] uppercase tracking-wider">
            Power BI Prototype Insights · Fictional Demonstration Data
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B162C] text-balance">
            Sports Opportunity Analytics
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            This dashboard presents insights from SportBridge AI&rsquo;s {analytics.totalDemoRecords}-record fictional demo dataset across Ahmedabad Football and Athletics opportunities, facilities, coaching directories, and sample athlete profiles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00E676] text-[#0B162C] text-xs font-bold rounded-lg hover:bg-[#1ef08a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV ({csvExport.totalRecords} Demo Records)</span>
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('demo-data')}
              className="px-4 py-2 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspect All {analytics.totalDemoRecords} Demo Records
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('find-for-me')}
              className="px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find Opportunities For Me
            </button>
          )}
        </div>
      </div>

      {/* Explicit Fictional Demo Data Disclaimer */}
      <div
        role="note"
        aria-label="Fictional demo data analytics disclaimer"
        className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm"
      >
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">
            Fictional Demonstration Data Disclaimer
          </p>
          <p className="text-amber-900 leading-relaxed">
            This report is based on fictional demonstration data created for the SportBridge AI prototype. It does not represent verified real-world sports records.
          </p>
        </div>
      </div>

      {/* Four Key Demo Statistics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Total Demo Records</span>
            <span className="text-[11px] font-semibold text-amber-900 inline-flex items-center gap-1">
              <FlaskConical className="w-3 h-3 text-amber-700" />
              DEMO DATA
            </span>
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-[#0B162C] tabular-nums">
            {analytics.totalDemoRecords}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {analytics.totalCoachesAndAcademies} coaches/academies · {analytics.totalFacilities} venues · {analytics.totalOpportunities} events · {analytics.totalAthleteProfiles} athletes
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Sports Covered</span>
            <Trophy className="w-4 h-4 text-[#047857]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2 flex-wrap">
            <span className="font-mono-tabular text-3xl font-bold text-[#0B162C] tabular-nums">
              2
            </span>
            <span className="text-xs font-semibold text-[#047857]">
              (Football and Athletics)
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            Football ({analytics.footballTotalRecordsCount} records) and Athletics ({analytics.athleticsTotalRecordsCount} records)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Categories</span>
            <Building2 className="w-4 h-4 text-[#047857]" />
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-[#0B162C] tabular-nums">
            {analytics.datasetCategoryDistribution.length}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {analytics.footballOpportunitiesCount} Football &amp; {analytics.athleticsOpportunitiesCount} Athletics events across {analytics.uniqueAreasCount} areas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Athlete Profiles</span>
            <Users className="w-4 h-4 text-[#047857]" />
          </div>
          <p className="mt-3 font-mono-tabular text-3xl font-bold text-[#0B162C] tabular-nums">
            {analytics.totalAthleteProfiles}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            Fictional sample athletes · {analytics.freeOpportunitiesCount} of {analytics.totalOpportunities} events ₹0 free entry
          </p>
        </div>
      </div>

      {/* Distribution Analytics: Category Distribution & Location Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Opportunity Category Distribution */}
        <section
          aria-label="Opportunity category distribution"
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#0B162C]">
                Opportunity Category Distribution
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {categoryScope === 'events'
                  ? `Breakdown across ${analytics.totalOpportunities} trials, tournaments, competitions, scholarships & camps`
                  : `Full breakdown across all 8 categories (${analytics.totalDemoRecords} demo records)`}
              </p>
            </div>

            <div className="inline-flex p-1 bg-slate-100 rounded-lg shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setCategoryScope('events')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryScope === 'events'
                    ? 'bg-white text-[#0B162C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                Events ({analytics.totalOpportunities})
              </button>
              <button
                type="button"
                onClick={() => setCategoryScope('dataset')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryScope === 'dataset'
                    ? 'bg-white text-[#0B162C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                All Categories ({analytics.totalDemoRecords})
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {activeCategoryRows.map((row) => {
              const barWidth = Math.max(8, Math.round((row.count / maxCategoryCount) * 100));
              const fbShare =
                row.count > 0 ? Math.round(((row.footballCount || 0) / row.count) * 100) : 0;
              return (
                <div key={row.key} className="py-3 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-semibold text-[#0B162C]">{row.label}</span>
                    <div className="flex items-center gap-3 font-mono-tabular tabular-nums text-xs text-slate-600">
                      <span>
                        Football: <strong className="text-[#0B162C]">{row.footballCount ?? 0}</strong>
                      </span>
                      <span aria-hidden="true">/</span>
                      <span>
                        Athletics: <strong className="text-[#047857]">{row.athleticsCount ?? 0}</strong>
                      </span>
                      <span className="font-bold text-[#0B162C] min-w-[68px] text-right">
                        {row.count} ({row.percentage}%)
                      </span>
                    </div>
                  </div>
                  <div
                    className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-[#0B162C] flex overflow-hidden"
                      style={{ width: `${barWidth}%` }}
                    >
                      {fbShare > 0 && (
                        <div
                          className="h-full bg-[#0B162C]"
                          style={{ width: `${fbShare}%` }}
                        />
                      )}
                      {100 - fbShare > 0 && (
                        <div
                          className="h-full bg-[#00E676]"
                          style={{ width: `${100 - fbShare}%` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0B162C] inline-block" />
                <span>Football</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#00E676] inline-block" />
                <span>Athletics</span>
              </span>
            </div>
            <span className="tabular-nums">Source: Fictional Demo Dataset</span>
          </div>
        </section>

        {/* Location Distribution */}
        <section
          aria-label="Ahmedabad location distribution"
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#0B162C]">
                Location Distribution
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {activeLocationRows.length} Ahmedabad areas ·{' '}
                {locationScope === 'all'
                  ? `${analytics.totalDemoRecords} total demo records`
                  : locationScope === 'opportunities'
                    ? `${analytics.totalOpportunities} events & scholarships`
                    : locationScope === 'football'
                      ? `${analytics.footballTotalRecordsCount} Football records`
                      : `${analytics.athleticsTotalRecordsCount} Athletics records`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: 'All (61)' },
                  { id: 'opportunities', label: `Events (${analytics.totalOpportunities})` },
                  { id: 'football', label: 'Football' },
                  { id: 'athletics', label: 'Athletics' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLocationScope(tab.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    locationScope === tab.id
                      ? 'bg-white text-[#0B162C] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B162C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
            {activeLocationRows.map((row) => {
              const barWidth = Math.max(8, Math.round((row.count / maxLocationCount) * 100));
              return (
                <div key={row.key} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-semibold text-[#0B162C]">{row.label}</span>
                    <span className="font-mono-tabular tabular-nums text-xs text-slate-700">
                      <strong className="text-[#0B162C]">{row.count}</strong>{' '}
                      <span className="text-slate-500">({row.percentage}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden" aria-hidden="true">
                    <div
                      className="h-full bg-[#047857] rounded-full"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Responsive Microsoft Power BI Dashboard Embed Container */}
      {isExpanded && (
        <div
          aria-hidden="true"
          onClick={() => setIsExpanded(false)}
          className="fixed inset-0 z-40 bg-[#0B162C]/60 backdrop-blur-xs"
        />
      )}
      <section
        aria-label="Power BI Analytics PDF Report Container"
        className={`bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5 ${
          isExpanded ? 'fixed inset-3 sm:inset-6 z-50 overflow-y-auto shadow-2xl' : ''
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <BarChart3 className="w-4 h-4 text-[#047857]" />
              <span className="font-semibold text-[#0B162C]">Microsoft Power BI Report</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-900 font-semibold">Fictional Demonstration Data</span>
              <span aria-hidden="true">·</span>
              <span>Open Access (No Login)</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B162C]">
              Power BI Analytics Report Viewer
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={ANALYTICS_PDF_REPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Full Analytics Report</span>
            </a>
            <a
              href={ANALYTICS_PDF_REPORT_URL}
              download="SportBridge_AI_Analytics.pdf"
              onClick={handleDownloadPdfReport}
              aria-busy={downloadingPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00E676] text-[#0B162C] text-xs font-bold rounded-lg hover:bg-[#1ef08a] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingPdf ? 'Downloading PDF...' : 'Download Analytics Report'}</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#047857]" />
              <span>Export Power BI CSV ({csvExport.totalRecords})</span>
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Expand className="w-3.5 h-3.5" />
                  <span>Expand Viewer</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowEmbedConfig((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-[#0B162C] text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>
                {showEmbedConfig
                  ? 'Hide Embed Settings'
                  : savedEmbedUrl
                    ? 'Update Embed URL'
                    : 'Add Embed URL Later'}
              </span>
            </button>
            {savedEmbedUrl && (
              <button
                type="button"
                onClick={handleResetPowerBiUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear URL</span>
              </button>
            )}
          </div>
        </div>

        {savedEmbedUrl && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="inline-flex p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setReportViewMode('pdf')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  reportViewMode === 'pdf'
                    ? 'bg-white text-[#0B162C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-[#047857]" />
                <span>Power BI PDF Report</span>
              </button>
              <button
                type="button"
                onClick={() => setReportViewMode('embed')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  reportViewMode === 'embed'
                    ? 'bg-white text-[#0B162C] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B162C]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#047857]" />
                <span>Interactive Live Embed</span>
              </button>
            </div>
          </div>
        )}

        {exportStatusMessage && (
          <div
            role="status"
            className="bg-emerald-50 border border-emerald-200 text-emerald-950 rounded-xl p-3.5 flex items-start justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{exportStatusMessage}</p>
            </div>
            <a
              href={`${import.meta.env.BASE_URL}${DEMO_CSV_FILENAME}`}
              download={DEMO_CSV_FILENAME}
              className="font-semibold text-[#047857] hover:underline whitespace-nowrap shrink-0"
            >
              Direct CSV Link
            </a>
          </div>
        )}

        {/* Optional Power BI URL Configuration Drawer (Never required to run SportBridge AI) */}
        {showEmbedConfig && (
          <form
            onSubmit={handleLoadPowerBiUrl}
            className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5"
          >
            <label
              htmlFor="powerbi-embed-url-input"
              className="block text-xs font-semibold text-slate-700"
            >
              Optional Power BI Embed URL (not required to use SportBridge AI)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  id="powerbi-embed-url-input"
                  type="url"
                  value={embedUrlInput}
                  onChange={(e) => {
                    setEmbedUrlInput(e.target.value);
                    if (embedUrlError) setEmbedUrlError('');
                  }}
                  placeholder={POWER_BI_EMBED_PLACEHOLDER}
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm font-mono-tabular border border-slate-300 rounded-lg bg-white text-[#0B162C] focus:outline-none focus:border-[#0B162C]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0B162C] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#132240] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load Power BI Report
              </button>
            </div>
            {embedUrlError && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {embedUrlError}
              </p>
            )}
          </form>
        )}

        {/* Responsive Embedded PDF / Live Embed Viewport */}
        <div
          className={`w-full rounded-xl border border-slate-200 bg-[#F8FAFC] overflow-hidden ${
            isExpanded
              ? 'h-[70vh] min-h-[420px]'
              : 'h-[460px] sm:h-[620px] lg:h-[760px]'
          }`}
        >
          {savedEmbedUrl && reportViewMode === 'embed' ? (
            <iframe
              title="SportBridge AI Power BI Sports Opportunity Analytics Dashboard"
              src={savedEmbedUrl}
              className="w-full h-full border-0"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            />
          ) : (
            <object
              data={`${ANALYTICS_PDF_REPORT_URL}#view=FitH`}
              type="application/pdf"
              aria-label="SportBridge AI Analytics Dashboard Power BI PDF Report"
              className="w-full h-full block"
            >
              <div className="w-full h-full p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#0B162C] text-[#00E676] flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="max-w-lg space-y-1.5">
                  <h4 className="font-display text-xl font-bold text-[#0B162C]">
                    SportBridge AI Analytics Dashboard (PDF)
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Inline PDF preview is unavailable on this browser or device. Use the buttons below to view or download the 61-record fictional demo Power BI report directly without logging in.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={ANALYTICS_PDF_REPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B162C] text-white text-xs font-semibold rounded-lg hover:bg-[#132240] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Full Analytics Report</span>
                  </a>
                  <a
                    href={ANALYTICS_PDF_REPORT_URL}
                    download="SportBridge_AI_Analytics.pdf"
                    onClick={handleDownloadPdfReport}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00E676] text-[#0B162C] text-xs font-bold rounded-lg hover:bg-[#1ef08a] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Analytics Report</span>
                  </a>
                </div>
              </div>
            </object>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 pt-1">
          <span>
            Fictional Demonstration Data · Report analyses 61 demo records · Accessible without login
          </span>
          <span className="font-mono-tabular text-[11px] text-slate-500 break-all">
            {ANALYTICS_PDF_REPORT_URL}
          </span>
        </div>
      </section>
    </div>
  );

  if (standalone) {
    return (
      <main id="sports-opportunity-analytics" className="min-h-screen bg-[#F8FAFC] py-10 sm:py-12">
        {content}
      </main>
    );
  }

  return (
    <section
      id="sports-opportunity-analytics"
      aria-label="Sports Opportunity Analytics"
      className="py-16 bg-white border-b border-slate-200 scroll-mt-20"
    >
      {content}
    </section>
  );
}
