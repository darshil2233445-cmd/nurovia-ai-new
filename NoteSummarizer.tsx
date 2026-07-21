import React, { useState, useRef } from "react";
import { Upload, FileText, CheckCircle2, Sparkles, BookOpen, Brain, ListCollapse, HelpCircle, Loader2, RefreshCw, Image, X } from "lucide-react";
import { StudentLevel, StudySuite } from "../types";
import MathText from "./MathText";
import { saveHistoryItem } from "../historyUtils";

interface NoteSummarizerProps {
  level: StudentLevel;
  onSuiteGenerated: (suite: StudySuite) => void;
  currentSuite: StudySuite | null;
}

export default function NoteSummarizer({ level, onSuiteGenerated, currentSuite }: NoteSummarizerProps) {
  const [topic, setTopic] = useState("");
  const [notesText, setNotesText] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedImage, setUploadedImage] = useState<{
    data: string;
    mimeType: string;
    name: string;
    previewUrl: string;
  } | null>(null);

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const isImage = file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name);
    const isText = file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(file.name);
    const isBinaryDoc = /\.(pdf|docx?|docm|pptx?)$/i.test(file.name);

    if (!isImage && !isText && !isBinaryDoc) {
      setError("Please upload a supported file (.pdf, .doc, .docx, .docm, .txt, .ppt, .pptx, .png, .jpg, .jpeg, .csv).");
      return;
    }

    setError(null);

    if (isImage || isBinaryDoc) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result;
        if (typeof dataUrl === "string") {
          const base64 = dataUrl.split(",")[1];
          let mimeType = file.type;
          if (!mimeType) {
            if (/\.(pdf)$/i.test(file.name)) mimeType = "application/pdf";
            else if (/\.(png)$/i.test(file.name)) mimeType = "image/png";
            else if (/\.(jpe?g)$/i.test(file.name)) mimeType = "image/jpeg";
            else if (/\.(docx)$/i.test(file.name)) mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            else if (/\.(doc)$/i.test(file.name)) mimeType = "application/msword";
            else mimeType = "application/octet-stream";
          }
          
          setUploadedImage({
            data: base64,
            mimeType: mimeType,
            name: file.name,
            previewUrl: isImage ? dataUrl : "" // no preview for docs
          });
          setNotesText(`[Attached Note File: ${file.name}]`);
          
          if (!topic) {
            const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
            setTopic(nameWithoutExt);
          }
        }
      };
      reader.onerror = () => {
        setError("Could not read file. Please try again.");
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result;
        if (typeof text === "string") {
          setNotesText(text);
          setUploadedImage(null); // Clear image if switching to text file
          setError(null);
          if (!topic) {
            const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
            setTopic(nameWithoutExt);
          }
        }
      };
      reader.onerror = () => {
        setError("Could not read file. Please try pasting your notes instead.");
      };
      reader.readAsText(file);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleGenerate = async () => {
    if (!notesText.trim() && !uploadedImage) {
      setError("Please paste some notes or upload a text/photo file first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const bodyPayload: any = {
        topic: topic || "Uploaded Study Notes",
        level
      };

      if (uploadedImage) {
        bodyPayload.image = uploadedImage.data;
        bodyPayload.mimeType = uploadedImage.mimeType;
        if (notesText && notesText !== `[Attached Note Image: ${uploadedImage.name}]`) {
          bodyPayload.text = notesText;
        }
      } else {
        bodyPayload.text = notesText;
      }

      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload)
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      
      const suite: StudySuite = {
        summary: data.summary || [],
        simplifiedExplanation: data.simplifiedExplanation || "",
        flashcards: data.flashcards || [],
        quiz: data.quiz || [],
        topic: topic || "Uploaded Notes",
        generatedAt: new Date().toLocaleDateString()
      };

      onSuiteGenerated(suite);
      
      saveHistoryItem({
        type: "note",
        title: suite.topic || "Untitled Note",
        data: { suite }
      });
    } catch (err: any) {
      console.error(err);
      setError("Failed to simplify notes. Please try with shorter text or check your API setup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="notes-summarizer-module" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Input Panel */}
      <div className="lg:col-span-5 flex flex-col space-y-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
              <FileText size={20} />
            </div>
            <div>
              <h2 className="font-display font-bold text-slate-800 text-lg">Note Simplifier & Summarizer</h2>
              <p className="text-xs text-slate-500">Transform raw content into clean study suites</p>
            </div>
          </div>

          {/* Topic name input */}
          <div className="space-y-1.5">
            <label htmlFor="topic-input" className="text-xs font-bold text-slate-700 font-display">
              Topic Name / Subject
            </label>
            <input
              id="topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Photosynthesis, Newton's Laws, Binary Trees..."
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-50 text-slate-800"
            />
          </div>

          {/* Drag & Drop Upload Block */}
          {uploadedImage ? (
            <div className="relative border border-blue-100 rounded-2xl p-4 bg-blue-50/10 flex flex-col items-center space-y-3">
              <div className="relative w-full max-h-40 overflow-hidden rounded-xl border border-slate-200 bg-white flex items-center justify-center p-4">
                {uploadedImage.previewUrl ? (
                  <img
                    src={uploadedImage.previewUrl}
                    alt="Uploaded Study Notes"
                    className="max-h-40 object-contain p-1"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex flex-col items-center text-slate-500 py-6">
                    <FileText size={40} className="mb-2 opacity-50" />
                    <span className="text-sm font-semibold">Document Attached</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setUploadedImage(null);
                    setNotesText("");
                  }}
                  className="absolute top-2 right-2 p-1.5 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full transition-colors shadow-xs"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <FileText size={15} className="text-blue-500 shrink-0" />
                <span className="truncate max-w-[200px]">{uploadedImage.name}</span>
                <span className="text-[10px] text-slate-400">({uploadedImage.mimeType.split("/")[1]?.toUpperCase() || 'FILE'})</span>
              </div>
            </div>
          ) : (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                dragActive
                  ? "border-blue-500 bg-blue-50/20"
                  : "border-slate-200 bg-slate-50 hover:bg-slate-100/50"
              }`}
              onClick={triggerFileSelect}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.docm,.txt,.ppt,.pptx,.png,.jpg,.jpeg,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-col items-center space-y-2">
                <Upload className="text-slate-400 w-8 h-8 animate-pulse" />
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-blue-600">Upload note photo or text file</span> or drag & drop
                </div>
                <p className="text-[10px] text-slate-400">Supports .txt, .md, .png, .jpg, .jpeg files</p>
              </div>
            </div>
          )}

          <div className="text-center text-xs font-semibold text-slate-400 font-display">— OR PASTE TEXT BELOW —</div>

          {/* Raw notes text input */}
          <div className="space-y-1.5">
            <label htmlFor="notes-textarea" className="text-xs font-bold text-slate-700 font-display">
              Paste Lecture Notes or Textbook Content
            </label>
            <textarea
              id="notes-textarea"
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder="Paste your notes here..."
              rows={8}
              className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-50 font-sans text-slate-800 leading-relaxed"
            />
          </div>

          {error && (
            <div className="text-xs bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Action button */}
          <button
            onClick={handleGenerate}
            disabled={loading || (!notesText.trim() && !uploadedImage)}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>StudyAI is formulating materials...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Generate Study Suite</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Column: Generated Output / Study Suite */}
      <div className="lg:col-span-7">
        {currentSuite ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="text-blue-500 w-5 h-5" />
                <div>
                  <h3 className="font-display font-bold text-slate-800 text-base">
                    Study Suite: {currentSuite.topic}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium font-mono">
                    Adapted for {level} Level • {currentSuite.generatedAt}
                  </p>
                </div>
              </div>
              <span className="text-xs bg-blue-100 text-blue-800 font-bold px-2.5 py-1 rounded-full">
                Active Deck
              </span>
            </div>

            <div className="p-5 space-y-6 flex-1 overflow-y-auto">
              {/* Simplified Explanation & Analogy */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-800">
                  <Brain size={18} className="text-indigo-600" />
                  <h4 className="font-display font-bold text-slate-800 text-[15px]">Simplified Concept Analogy</h4>
                </div>
                <div className="bg-indigo-50/40 border border-indigo-100 p-4 rounded-xl leading-relaxed text-sm text-slate-700">
                  <MathText content={currentSuite.simplifiedExplanation} />
                </div>
              </div>

              {/* Summary Key Points */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-slate-800">
                  <ListCollapse size={18} className="text-blue-600" />
                  <h4 className="font-display font-bold text-slate-800 text-[15px]">Core Key Summaries</h4>
                </div>
                <ul className="space-y-2">
                  {currentSuite.summary.map((point, index) => (
                    <li key={index} className="flex gap-2.5 items-start text-sm text-slate-600">
                      <span className="mt-1.5 shrink-0 block w-1.5 h-1.5 rounded-full bg-blue-500" />
                      <span className="leading-relaxed">
                        <MathText content={point} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Study Materials Stats */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="border border-slate-250 rounded-xl p-3.5 bg-slate-50 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 font-display uppercase tracking-wider">
                      Flashcards Ready
                    </div>
                    <div className="text-xl font-display font-bold text-slate-800">
                      {currentSuite.flashcards.length} Cards
                    </div>
                  </div>
                  <BookOpen size={20} className="text-slate-400" />
                </div>

                <div className="border border-slate-250 rounded-xl p-3.5 bg-slate-50 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 font-display uppercase tracking-wider">
                      Practice Quiz MCQ
                    </div>
                    <div className="text-xl font-display font-bold text-slate-800">
                      {currentSuite.quiz.length} Questions
                    </div>
                  </div>
                  <HelpCircle size={20} className="text-slate-400" />
                </div>
              </div>

              {/* Guidance for studying */}
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-150 text-xs text-slate-500 leading-relaxed text-center font-display">
                🎉 These flashcards & quizzes have been automatically imported into the <span className="font-bold text-blue-600">Flashcard Deck Studio</span> and <span className="font-bold text-blue-600">Practice Hub</span>! Switch to those modules in the top bar to test your knowledge.
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 h-full min-h-[400px] flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center border border-blue-100">
              <Sparkles size={24} className="text-blue-600 animate-pulse" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-700 text-base">Your Study Materials Will Appear Here</h3>
              <p className="text-slate-400 text-xs max-w-sm mt-1 mx-auto leading-relaxed">
                Add lecture notes or upload text documents in the left panel to generate flashcards, practice quizzes, and intuitive explanations.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
