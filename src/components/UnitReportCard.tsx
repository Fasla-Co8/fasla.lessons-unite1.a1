import React, { useState } from 'react';
import { Award, Check, Copy, MessageCircle, Star } from 'lucide-react';
import { UNIT_1_LESSONS } from '../data/unit1';
import { UserProgress } from '../types/curriculum';
import { buildWhatsAppReportMessage, buildWhatsAppReportUrl } from '../utils/audio';

interface UnitReportCardProps {
  progress: UserProgress;
}

export const UnitReportCard: React.FC<UnitReportCardProps> = ({ progress }) => {
  const [copied, setCopied] = useState(false);

  const reportUrl = buildWhatsAppReportUrl(progress, UNIT_1_LESSONS);
  const reportText = buildWhatsAppReportMessage(progress, UNIT_1_LESSONS);

  const scores = UNIT_1_LESSONS.map((l) => progress.lessons[l.id]?.bestScore ?? 0);
  const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / UNIT_1_LESSONS.length);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="w-full max-w-[760px] mx-auto bg-white rounded-3xl border-2 border-[#12C474]/40 p-6 sm:p-7 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#0B8F52] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0F1E3A]">
              تهانينا يا {progress.learnerName}! أنهيت الفصل الأول بالكامل
            </h2>
            <p className="text-sm text-slate-600">
              تقرير درجاتك الكامل جاهز الآن للإرسال عبر واتساب إلى الرقم <span dir="ltr" className="font-en font-bold">01201847164</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 tabular-nums">
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 text-[#0B8F52] font-extrabold text-base" dir="ltr">
            {avgScore}%
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-700 font-extrabold text-base flex items-center gap-1" dir="ltr">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span>{progress.stars}</span>
          </div>
        </div>
      </div>

      {/* 6-Lesson Score Breakdown Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
        {UNIT_1_LESSONS.map((lesson) => {
          const lp = progress.lessons[lesson.id];
          const score = lp?.bestScore ?? 0;
          return (
            <div
              key={lesson.id}
              className="rounded-xl bg-[#F6F8FB] px-4 py-2.5 flex items-center justify-between text-sm"
            >
              <span className="font-bold text-[#0F1E3A]">
                {lesson.order}. {lesson.titleAr}
              </span>
              <span dir="ltr" className="font-en font-extrabold text-[#0B8F52] tabular-nums">
                {score}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Prepared WhatsApp Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <a
          href={reportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-12 px-6 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-base flex items-center justify-center gap-2.5 transition-colors shadow-xs"
        >
          <MessageCircle className="w-5 h-5 fill-current" />
          <span>إرسال النتيجة كاملة على واتساب</span>
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="h-12 px-5 rounded-full border border-slate-200 hover:border-[#1768E5] text-slate-700 hover:text-[#1768E5] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-[#12C474]" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'تم نسخ التقرير' : 'نسخ نص الرسالة'}</span>
        </button>
      </div>
    </div>
  );
};
