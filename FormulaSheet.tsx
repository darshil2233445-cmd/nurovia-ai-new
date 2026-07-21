import React, { useState } from "react";
import { Table, Sparkles, BookOpen, AlertCircle, HelpCircle, Loader2, ListCollapse } from "lucide-react";
import { FormulaSheet as FormulaSheetType, StudentLevel } from "../types";
import MathText from "./MathText";
import { saveHistoryItem } from "../historyUtils";

interface FormulaSheetProps {
  level: StudentLevel;
}

const FALLBACK_FORMULAS: FormulaSheetType = {
  title: "Classical Mechanics Formula Sheet",
  formulas: [
    {
      name: "Newton's Second Law",
      equation: "F = m * a",
      variables: "F = Force (Newtons, N); m = mass (kilograms, kg); a = acceleration (meters per second squared, m/s²)",
      realLifeExample: "It takes more force to accelerate a heavy school bus than a light bicycle at the same rate.",
      commonMistake: "Forgetting that F represents the net sum of all forces acting on the object, not just a single force."
    },
    {
      name: "Kinetic Energy",
      equation: "KE = 0.5 * m * v²",
      variables: "KE = Kinetic Energy (Joules, J); m = mass (kilograms, kg); v = velocity (meters per second, m/s)",
      realLifeExample: "Doubling your driving speed quadruples the braking distance needed because kinetic energy is proportional to velocity squared.",
      commonMistake: "Forgetting to square the velocity (v) when calculating the energy."
    },
    {
      name: "Work Done",
      equation: "W = F * d * cos(θ)",
      variables: "W = Work (Joules, J); F = Force (Newtons, N); d = displacement (meters, m); θ = angle between force and displacement vectors",
      realLifeExample: "Carrying a heavy backpack while walking horizontally on a flat floor does no work on the backpack because the walking motion is perpendicular to gravity.",
      commonMistake: "Failing to check the angle θ; work is zero if force is applied perpendicular to displacement."
    },
    {
      name: "Gravitational Potential Energy",
      equation: "PE = m * g * h",
      variables: "PE = Potential Energy (Joules, J); m = mass (kg); g = gravity constant (approx. 9.81 m/s²); h = height (meters, m)",
      realLifeExample: "A rollercoaster sitting at the peak of the highest drop has maximum gravitational potential energy.",
      commonMistake: "Forgetting that height (h) is relative to a reference level; ensure the reference baseline is consistent."
    }
  ]
};

export default function FormulaSheet({ level }: FormulaSheetProps) {
  const [sheet, setSheet] = useState<FormulaSheetType>(FALLBACK_FORMULAS);
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic name.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/generate-formula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, level })
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();
      if (data && data.formulas) {
        setSheet(data);
        saveHistoryItem({
          type: "formula",
          title: data.title || topic,
          data: { sheet: data }
        });
      } else {
        throw new Error("Invalid formula structure received.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to generate formula sheet. Please check your topic and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="formula-sheet-module" className="space-y-6">
      {/* Input panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 space-y-1.5">
          <label htmlFor="formula-topic" className="text-xs font-bold text-slate-700 font-display flex items-center gap-1">
            <BookOpen size={14} className="text-blue-600" />
            Enter Subject or Chapter Name
          </label>
          <input
            id="formula-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., AP Calculus Derivatives, Organic Chemistry Reactions, Microeconomics Cost Functions..."
            className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-50 text-slate-800"
          />
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading || !topic.trim()}
          className="py-2.5 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-display font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm flex items-center gap-1.5 shrink-0 justify-center"
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Generating Library...</span>
            </>
          ) : (
            <>
              <Sparkles size={14} />
              <span>Generate Formula Library</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 text-rose-700 text-xs font-medium flex items-center gap-1.5">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {/* Sheet Content Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
          <Table size={18} className="text-blue-600" />
          <h3 className="font-display font-bold text-slate-800 text-base">{sheet.title}</h3>
        </div>

        {/* List layout optimized for both desktop & mobile */}
        <div className="divide-y divide-slate-100 overflow-x-auto">
          {/* Header Row (Hidden on mobile) */}
          <div className="hidden md:flex bg-slate-50/30 font-display font-bold text-[11px] text-slate-400 uppercase tracking-wider py-3 px-6">
            <div className="w-1/4">Concept / Formula</div>
            <div className="w-1/3">Variable Guide</div>
            <div className="w-1/4">Real-Life Analogy</div>
            <div className="w-1/6">Student Trap</div>
          </div>

          <div className="divide-y divide-slate-100">
            {sheet.formulas.map((item, index) => (
              <div
                key={index}
                className="flex flex-col md:flex-row py-5 px-6 gap-4 text-sm hover:bg-slate-50/30 transition-colors"
              >
                {/* Name & Formula block */}
                <div className="md:w-1/4 space-y-1.5">
                  <h4 className="font-display font-bold text-slate-800 text-sm">{item.name}</h4>
                  <div className="inline-block bg-slate-900 text-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-700 font-sans">
                    <MathText content={"$" + item.equation + "$"} />
                  </div>
                </div>

                {/* Variable Breakdown */}
                <div className="md:w-1/3 space-y-1">
                  <span className="md:hidden text-[10px] font-bold text-slate-400 uppercase block font-display">
                    Variables
                  </span>
                  <div className="text-slate-600 text-xs leading-relaxed">
                    <MathText content={item.variables} />
                  </div>
                </div>

                {/* Real-Life Analogy */}
                <div className="md:w-1/4 space-y-1">
                  <span className="md:hidden text-[10px] font-bold text-slate-400 uppercase block font-display">
                    Real-Life Analogy
                  </span>
                  <div className="text-slate-700 text-xs leading-relaxed italic bg-blue-50/30 border border-blue-100/50 rounded-xl p-2.5 md:p-0 md:bg-transparent md:border-0 md:rounded-none">
                    <MathText content={item.realLifeExample} />
                  </div>
                </div>

                {/* Student Trap */}
                <div className="md:w-1/6 space-y-1">
                  <span className="md:hidden text-[10px] font-bold text-rose-500 uppercase block font-display">
                    Common Trap
                  </span>
                  <div className="text-xs text-rose-700 font-medium bg-rose-50 border border-rose-100/50 rounded-xl p-2.5 md:p-0 md:bg-transparent md:border-0 md:rounded-none flex gap-1.5">
                    <AlertCircle size={14} className="shrink-0 text-rose-500 md:hidden" />
                    <div className="w-full">
                      <MathText content={item.commonMistake} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
