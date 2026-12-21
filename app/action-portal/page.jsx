"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Copy,
  ExternalLink,
  FileText,
  CheckCircle2,
  Download,
  ShieldCheck,
  Search,
  Lock,
  Sparkles,
  ArrowRight,
  RotateCcw
} from "lucide-react";
import { generateComplaintPdf } from "@/lib/generateComplaintPdf";
import { buildDuckDuckGoSearchUrl } from "@/lib/searchPrivacy";

const RECIPIENT_PRESETS = [
  {
    id: "un_sogi",
    label: "UN Independent Expert on SOGI",
    to: "United Nations Independent Expert on Protection Against Violence and Discrimination Based on Sexual Orientation and Gender Identity (OHCHR)",
  },
  {
    id: "nhri",
    label: "National Human Rights Commission (NHRI)",
    to: "National Human Rights Commission (NHRC) / Accredited NHRI",
  },
  {
    id: "ombudsman",
    label: "Regional Ombudsman / Oversight Body",
    to: "Regional Human Rights Ombudsman / Institutional Oversight Commission",
  },
  {
    id: "custom",
    label: "Custom Authority / Organization",
    to: "",
  },
];

const INITIAL_BUILDER = {
  recipientPreset: "un_sogi",
  customRecipient: "",
  anonymous: true,
  senderName: "",
  senderContact: "",
  incidentDate: "",
  country: "",
  region: "",
  category: "Discrimination / Harassment",
  summary: "",
  rightsViolated:
    "the right to life, liberty, and security of person, non-discrimination, and protection from cruel, inhuman, or degrading treatment",
  demands:
    "Take disciplinary action against those responsible and ensure immediate protection against retaliation.",
};

export default function ActionPortalPage() {
  const [builder, setBuilder] = useState(INITIAL_BUILDER);
  const [activeTab, setActiveTab] = useState("builder"); // 'builder' | 'preview'
  const [copied, setCopied] = useState(false);
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);
  const [pdfMessage, setPdfMessage] = useState("");
  const [aidQuery, setAidQuery] = useState("");

  const resolvedRecipient = useMemo(() => {
    if (builder.recipientPreset === "custom") {
      return builder.customRecipient.trim() || "[Authority / Commission Name]";
    }
    return (
      RECIPIENT_PRESETS.find((r) => r.id === builder.recipientPreset)?.to ||
      "[Human Rights Commission / UN Independent Expert on SOGI]"
    );
  }, [builder.recipientPreset, builder.customRecipient]);

  const templateText = useMemo(() => {
    const today = new Date().toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const senderLine = builder.anonymous
      ? "[Name Withheld for Safety]"
      : builder.senderName.trim() || "[Your Name]";
    const contactLine = builder.anonymous
      ? "[Anonymous / Secure Relay Only]"
      : builder.senderContact.trim() || "[Secure Email / Contact]";
    const dateLine = builder.incidentDate || "[Date of Incident]";
    const locationLine =
      [builder.region.trim(), builder.country.trim()].filter(Boolean).join(", ") ||
      "[Location of Incident, including City and State]";
    const descriptionLine =
      builder.summary.trim() ||
      "[Describe the events clearly and chronologically. Include names or badge numbers only if safe to disclose. Do not attach sensitive evidence over unencrypted channels.]";

    return `${senderLine}
${contactLine}
${today}

To: ${resolvedRecipient}
[Authority Address or Secure Submission Channel]

SUBJECT: URGENT COMPLAINT REGARDING HUMAN RIGHTS VIOLATION (${builder.category || "SOGI Incident"})

Dear Sir/Madam,

I am writing to formally submit a complaint regarding a serious human rights violation that occurred on ${dateLine} at ${locationLine}.

INCIDENT DESCRIPTION:
${descriptionLine}

RIGHTS VIOLATED:
This incident constitutes a direct violation of fundamental human rights, specifically ${builder.rightsViolated.trim() || "[relevant human rights protections]"}.

DEMANDS FOR ACTION:
I respectfully urge this honorable body to:
1. Register this complaint officially.
2. Initiate an immediate, impartial investigation into this matter.
3. ${builder.demands.trim() || "[Specify any additional protection or accountability demands]"}

Thank you for your prompt attention to this urgent matter.

Sincerely,

${builder.anonymous ? '"Signed Anonymously for Security"' : builder.senderName.trim() || "[Your Signature]"}`;
  }, [builder, resolvedRecipient]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(templateText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([templateText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sogi-shield-complaint-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const handlePdfAction = async (action = "download") => {
    setIsBuildingPdf(true);
    setPdfMessage("");
    try {
      const reportData = {
        id: "PORTAL-DRAFT",
        timestamp: new Date().toISOString(),
        country: builder.country.trim() || "Unspecified",
        region: builder.region.trim() || "Unspecified",
        category: builder.category || "Human Rights Violation",
        summary:
          builder.summary.trim() ||
          "Formal complaint draft assembled via SOGI-Shield Global Action Portal.",
        status: "HEATMAP_AGGREGATED",
        reportedToAuthorities: false,
        authorityDetails: `Addressed to: ${resolvedRecipient}`,
        evidenceLinks: [],
      };
      await generateComplaintPdf(reportData, { action });
      setPdfMessage(
        action === "download"
          ? "PDF dossier generated locally and downloaded."
          : "PDF preview opened in a new tab."
      );
    } catch (err) {
      console.error("Action portal PDF error:", err);
      setPdfMessage("Could not generate PDF. Please try downloading the .txt copy.");
    } finally {
      setIsBuildingPdf(false);
    }
  };

  return (
    <div className="flex-1 container mx-auto px-4 py-8 sm:py-12 max-w-6xl relative z-10">
      {/* Header */}
      <div className="mb-8 sm:mb-10 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-mint/10 border border-mint/30 px-3.5 py-1.5 rounded-full text-[11px] font-bold text-mint uppercase tracking-widest mb-4">
          <Lock size={12} />
          <span>100% Client-Side • Zero Server Storage</span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-4 text-transparent bg-clip-text bg-linear-to-r from-coral via-iris to-mint drop-shadow-[0_0_20px_rgba(251,78,119,0.3)]">
          Global Human Rights Action Portal
        </h1>
        <p className="text-slate-300 text-sm sm:text-base md:text-lg leading-relaxed">
          Build a standardized complaint dossier entirely in your browser and submit it directly to international commissions, ombudsmen, or legal aid organizations worldwide.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Left Column: Directories, Private Aid Search, Guidelines */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 sm:p-6 rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <h2 className="font-bold text-white uppercase tracking-widest text-xs mb-3">
              Direct Filing &amp; Directories
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mb-4 leading-relaxed">
              Submit your finalized dossier through official international or national bodies:
            </p>

            <div className="space-y-2.5">
              <a
                href="https://sps.un.org/english/rights"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 bg-black/40 hover:bg-white/10 border border-white/10 rounded-2xl transition-all group"
              >
                <span className="font-bold text-xs sm:text-sm text-slate-200 group-hover:text-mint transition-colors">
                  UN Human Rights Submissions
                </span>
                <ExternalLink size={15} className="text-slate-500 group-hover:text-mint transition-colors shrink-0" />
              </a>

              <a
                href="https://ganhri.org/membership/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 bg-black/40 hover:bg-white/10 border border-white/10 rounded-2xl transition-all group"
              >
                <span className="font-bold text-xs sm:text-sm text-slate-200 group-hover:text-iris-400 transition-colors">
                  Global NHRI Directory
                </span>
                <ExternalLink size={15} className="text-slate-500 group-hover:text-iris-400 transition-colors shrink-0" />
              </a>

              <a
                href="https://outrightinternational.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 bg-black/40 hover:bg-white/10 border border-white/10 rounded-2xl transition-all group"
              >
                <span className="font-bold text-xs sm:text-sm text-slate-200 group-hover:text-coral transition-colors">
                  Outright International
                </span>
                <ExternalLink size={15} className="text-slate-500 group-hover:text-coral transition-colors shrink-0" />
              </a>
            </div>

            {/* Private DuckDuckGo Legal Aid Finder */}
            <div className="mt-5 pt-5 border-t border-white/10">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Find Local Legal Aid (DuckDuckGo)
              </label>
              <div className="flex gap-2">
                <div className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 flex items-center gap-2">
                  <Search size={13} className="text-mint shrink-0" />
                  <input
                    type="text"
                    value={aidQuery}
                    onChange={(e) => setAidQuery(e.target.value)}
                    placeholder="Country or city..."
                    className="bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none w-full"
                  />
                </div>
                <a
                  href={buildDuckDuckGoSearchUrl(
                    `${aidQuery.trim() || builder.country.trim() || ""} LGBTQ human rights legal aid`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-mint/15 hover:bg-mint/25 border border-mint/40 text-mint font-bold px-3 rounded-xl flex items-center justify-center transition-colors text-xs"
                  title="Search privately on DuckDuckGo"
                >
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-md border border-white/10 p-5 sm:p-6 rounded-3xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-linear-to-b from-iris via-coral to-mint"></div>
            <h3 className="font-bold text-white mb-3 uppercase tracking-widest text-xs">
              Safety &amp; Filing Guidelines
            </h3>
            <ul className="text-xs sm:text-sm text-slate-300 space-y-3 list-disc pl-4 marker:text-mint leading-relaxed">
              <li>
                <strong className="text-white">Stay factual:</strong> Stick strictly to dates, actions, and verifiable details.
              </li>
              <li>
                <strong className="text-white">Withhold identity if unsafe:</strong> You can file anonymously or omit your address when fearing retaliation.
              </li>
              <li>
                <strong className="text-white">Use encrypted channels:</strong> Never attach sensitive images over unencrypted email.
              </li>
            </ul>
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-col gap-2">
              <Link
                href="/report"
                className="text-xs font-bold text-coral hover:underline inline-flex items-center gap-1.5"
              >
                <span>Submit an Anonymous Incident Report</span>
                <ArrowRight size={13} />
              </Link>
              <Link
                href="/track"
                className="text-xs font-bold text-mint hover:underline inline-flex items-center gap-1.5"
              >
                <span>Track or Edit an Existing Case</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Dossier Builder & Live Preview */}
        <div className="lg:col-span-2 bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col">
          {/* Top Bar */}
          <div className="bg-black/40 border-b border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2 bg-black/50 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab("builder")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "builder"
                    ? "bg-iris text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sparkles size={13} />
                <span>Customize Letter</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-mint/20 text-mint border border-mint/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FileText size={13} />
                <span>Preview Text</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={copyToClipboard}
                className="flex-1 sm:flex-none bg-white/10 hover:bg-white/15 active:scale-95 text-white font-bold py-2 px-3.5 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs border border-white/15 cursor-pointer"
              >
                {copied ? (
                  <>
                    <CheckCircle2 size={14} className="text-mint" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="flex-1 sm:flex-none bg-white/10 hover:bg-white/15 active:scale-95 text-white font-bold py-2 px-3.5 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs border border-white/15 cursor-pointer"
              >
                <Download size={14} className="text-iris-300" />
                <span>.TXT</span>
              </button>
              <button
                type="button"
                onClick={() => handlePdfAction("download")}
                disabled={isBuildingPdf}
                className="flex-1 sm:flex-none bg-linear-to-r from-coral via-iris to-mint hover:opacity-95 active:scale-95 text-white font-bold py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs border border-white/20 shadow-[0_0_15px_rgba(251,78,119,0.3)] cursor-pointer disabled:opacity-50"
              >
                <Download size={14} />
                <span>{isBuildingPdf ? "Building..." : "PDF Dossier"}</span>
              </button>
            </div>
          </div>

          {pdfMessage && (
            <div className="mx-5 sm:mx-6 mt-4 p-3 rounded-xl bg-mint/15 border border-mint/40 text-mint text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
              <ShieldCheck size={15} className="shrink-0" />
              <span>{pdfMessage}</span>
            </div>
          )}

          {/* Body */}
          <div className="p-5 sm:p-6 flex-1">
            {activeTab === "builder" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Recipient Authority
                    </label>
                    <select
                      value={builder.recipientPreset}
                      onChange={(e) =>
                        setBuilder({ ...builder, recipientPreset: e.target.value })
                      }
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                    >
                      {RECIPIENT_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id} className="bg-slate-900">
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {builder.recipientPreset === "custom" && (
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={builder.customRecipient}
                        onChange={(e) =>
                          setBuilder({ ...builder, customRecipient: e.target.value })
                        }
                        placeholder="Enter commission, court, or authority name"
                        className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2 flex items-center justify-between bg-black/30 border border-white/10 rounded-xl px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-white">Withhold Personal Identity</div>
                      <div className="text-[11px] text-slate-400">
                        Recommended if you fear retaliation or surveillance.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={builder.anonymous}
                      onChange={(e) =>
                        setBuilder({ ...builder, anonymous: e.target.checked })
                      }
                      className="w-4 h-4 accent-mint cursor-pointer"
                    />
                  </div>

                  {!builder.anonymous && (
                    <>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Your Name
                        </label>
                        <input
                          type="text"
                          value={builder.senderName}
                          onChange={(e) =>
                            setBuilder({ ...builder, senderName: e.target.value })
                          }
                          placeholder="Full name or alias"
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Secure Contact
                        </label>
                        <input
                          type="text"
                          value={builder.senderContact}
                          onChange={(e) =>
                            setBuilder({ ...builder, senderContact: e.target.value })
                          }
                          placeholder="ProtonMail / Signal contact"
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Incident Date
                    </label>
                    <input
                      type="date"
                      value={builder.incidentDate}
                      onChange={(e) =>
                        setBuilder({ ...builder, incidentDate: e.target.value })
                      }
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Category
                    </label>
                    <input
                      type="text"
                      value={builder.category}
                      onChange={(e) =>
                        setBuilder({ ...builder, category: e.target.value })
                      }
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Country
                    </label>
                    <input
                      type="text"
                      value={builder.country}
                      onChange={(e) =>
                        setBuilder({ ...builder, country: e.target.value })
                      }
                      placeholder="e.g., India, Brazil, UK"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      City / State / Region
                    </label>
                    <input
                      type="text"
                      value={builder.region}
                      onChange={(e) =>
                        setBuilder({ ...builder, region: e.target.value })
                      }
                      placeholder="e.g., Mumbai, Maharashtra"
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Factual Incident Description
                  </label>
                  <textarea
                    rows={4}
                    value={builder.summary}
                    onChange={(e) =>
                      setBuilder({ ...builder, summary: e.target.value })
                    }
                    placeholder="Describe what happened chronologically. Stays strictly in your browser memory."
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Rights Violated
                  </label>
                  <textarea
                    rows={2}
                    value={builder.rightsViolated}
                    onChange={(e) =>
                      setBuilder({ ...builder, rightsViolated: e.target.value })
                    }
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Specific Demands
                  </label>
                  <textarea
                    rows={2}
                    value={builder.demands}
                    onChange={(e) =>
                      setBuilder({ ...builder, demands: e.target.value })
                    }
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs sm:text-sm focus:outline-none focus:border-iris"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setBuilder(INITIAL_BUILDER)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>Reset Draft</span>
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handlePdfAction("open")}
                      disabled={isBuildingPdf}
                      className="bg-white/10 hover:bg-white/15 text-white text-xs font-bold py-2 px-3.5 rounded-xl border border-white/10 cursor-pointer transition-all"
                    >
                      Preview PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("preview")}
                      className="bg-iris/20 hover:bg-iris/30 text-iris-200 hover:text-white text-xs font-bold py-2 px-3.5 rounded-xl border border-iris/40 cursor-pointer transition-all"
                    >
                      Review Letter →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <pre className="text-xs sm:text-sm text-slate-300 font-mono whitespace-pre-wrap leading-relaxed bg-black/40 p-4 sm:p-6 rounded-2xl border border-white/5 shadow-inner selection:bg-coral/30">
                {templateText}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
