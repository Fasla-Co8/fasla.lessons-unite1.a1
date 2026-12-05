import React from 'react';
import { CheckCircle2, Circle, Volume2 } from 'lucide-react';
import { WritingExercise } from '../../types/curriculum';
import { speakEnglish } from '../../utils/audio';

interface WritingStepProps {
  exercise: WritingExercise;
  value: string;
  checked: boolean;
  isCorrect: boolean;
  onChange: (val: string) => void;
}

export const WritingStep: React.FC<WritingStepProps> = ({
  exercise,
  value,
  checked,
  isCorrect,
  onChange,
}) => {
  const lower = value.toLowerCase();

  const rubricResults = (exercise.rubricKeywords || []).map((item) => ({
    ...item,
    met: item.patterns.some((p) => lower.includes(p.toLowerCase())),
  }));

  return (
    <div className="w-full max-w-[620px] mx-auto flex flex-col items-center">
      <h2 className="text-xl sm:text-2xl font-bold text-[#0F1E3A] text-center mb-3">
        {exercise.instructionAr}
      </h2>
      <p className="text-sm sm:text-base text-slate-600 text-center mb-6 max-w-lg">
        {exercise.promptAr}
      </p>

      {exercise.mode === 'fix' && exercise.brokenSentence && (
        <div className="w-full max-w-[540px] mb-5 p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-center">
          <span className="text-xs font-semibold text-amber-800 block mb-1">
            الجملة المطلوب تصحيحها:
          </span>
          <p dir="ltr" className="font-en text-lg font-semibold text-slate-800 line-through decoration-rose-400/70">
            {exercise.brokenSentence}
          </p>
        </div>
      )}

      <div className="w-full max-w-[540px]">
        <textarea
          dir="ltr"
          rows={exercise.mode === 'guided' ? 4 : 2}
          disabled={checked}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            exercise.mode === 'guided'
              ? "Hello! My name is... Nice to meet you!"
              : "Write the corrected English sentence..."
          }
          className={`w-full p-4 rounded-2xl border-2 font-en text-base sm:text-lg leading-relaxed focus:outline-none transition-colors resize-none ${
            checked
              ? isCorrect
                ? 'bg-emerald-50 border-[#12C474] text-emerald-950'
                : 'bg-rose-50 border-rose-400 text-rose-950'
              : 'bg-white border-slate-200 focus:border-[#1768E5] text-[#0F1E3A]'
          }`}
        />

        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            disabled={!value.trim()}
            onClick={() => speakEnglish(value)}
            className="inline-flex items-center gap-1.5 font-semibold text-[#1768E5] disabled:text-slate-300 hover:underline"
          >
            <Volume2 className="w-4 h-4" />
            <span>استمع لنطق ما كتبتَه</span>
          </button>
          <span className="tabular-nums">
            عدد الكلمات: {value.trim() ? value.trim().split(/\s+/).length : 0}
          </span>
        </div>

        {/* Live Writing Rubric for guided mode */}
        {exercise.mode === 'guided' && rubricResults.length > 0 && (
          <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <p className="text-xs font-bold text-slate-700">قائمة التحقق التلقائي لكتابتك:</p>
            {rubricResults.map((rule) => (
              <div key={rule.id} className="flex items-center gap-2.5 text-sm">
                {rule.met ? (
                  <CheckCircle2 className="w-4 h-4 text-[#12C474] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span className={rule.met ? 'text-emerald-900 font-semibold' : 'text-slate-600'}>
                  {rule.labelAr}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Show model answer after checking */}
        {checked && (
          <div className="mt-4 p-4 rounded-xl bg-[#F4F8FD] border border-slate-200">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-[#0E3168]">النموذج المقترح:</span>
              <button
                type="button"
                onClick={() => speakEnglish(exercise.modelAnswerEn)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1768E5]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>استماع</span>
              </button>
            </div>
            <p dir="ltr" className="font-en font-semibold text-[#0F1E3A]">
              {exercise.modelAnswerEn}
            </p>
            <p className="text-xs text-slate-500 mt-1">{exercise.modelAnswerAr}</p>
          </div>
        )}
      </div>
    </div>
  );
};
