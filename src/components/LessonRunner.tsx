import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  Flame,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Exercise,
  Lesson,
  UserProgress,
  VoiceGender,
} from '../types/curriculum';
import { UNIT_1_LESSONS } from '../data/unit1';
import { normalizeEnglish, playFeedbackTone, speakEnglish } from '../utils/audio';
import { UnitReportCard } from './UnitReportCard';
import { VideoIntroStep } from './exercises/VideoIntroStep';
import { PhotoChoiceStep } from './exercises/PhotoChoiceStep';
import { FillBlankStep } from './exercises/FillBlankStep';
import { MatchingStep } from './exercises/MatchingStep';
import { ListeningTypeStep } from './exercises/ListeningTypeStep';
import { WritingStep } from './exercises/WritingStep';
import { SpeakingStep } from './exercises/SpeakingStep';

interface LessonRunnerProps {
  lesson: Lesson;
  progress: UserProgress;
  onToggleBookmark: (vocabId: string) => void;
  onCompleteLesson: (lessonId: string, scorePct: number, starsEarned: number) => boolean; // returns true if streak updated today
  onExit: () => void;
}

const ARABIC_WEEKDAYS = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];

export const LessonRunner: React.FC<LessonRunnerProps> = ({
  lesson,
  progress,
  onToggleBookmark,
  onCompleteLesson,
  onExit,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<'exercise' | 'summary' | 'streak' | 'unit_report'>('exercise');
  const [muted, setMuted] = useState(false);

  // Per-step interaction state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [selectedBlankWord, setSelectedBlankWord] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [listeningText, setListeningText] = useState('');
  const [listeningTiles, setListeningTiles] = useState<string[]>([]);
  const [writingText, setWritingText] = useState('');
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [spokenPassed, setSpokenPassed] = useState(false);

  const [checked, setChecked] = useState(false);
  const [stepCorrect, setStepCorrect] = useState(false);
  const [gradedResults, setGradedResults] = useState<Record<string, boolean>>({});
  const [finalScorePct, setFinalScorePct] = useState(100);
  const [earnedStars, setEarnedStars] = useState(lesson.starsReward);

  const currentExercise: Exercise | undefined = lesson.exercises[stepIndex];
  const totalSteps = lesson.exercises.length;

  const progressBarPct =
    phase !== 'exercise'
      ? 100
      : Math.round(((stepIndex + (checked ? 1 : 0.25)) / totalSteps) * 100);

  const resetStepInputs = () => {
    setSelectedOptionId(null);
    setSelectedBlankWord(null);
    setMatchedIds([]);
    setListeningText('');
    setListeningTiles([]);
    setWritingText('');
    setSpokenTranscript('');
    setSpokenPassed(false);
    setChecked(false);
    setStepCorrect(false);
  };

  const canCheck = useMemo(() => {
    if (!currentExercise) return false;
    switch (currentExercise.type) {
      case 'video_intro':
        return true;
      case 'photo_choice':
        return selectedOptionId !== null;
      case 'fill_blank':
        return selectedBlankWord !== null;
      case 'matching':
        return matchedIds.length === currentExercise.pairs.length;
      case 'listening_type':
        return currentExercise.mode === 'tiles'
          ? listeningTiles.length > 0
          : listeningText.trim().length > 0;
      case 'writing_exercise':
        return writingText.trim().length > 2;
      case 'speaking_exercise':
        return spokenTranscript.trim().length > 0;
      default:
        return false;
    }
  }, [
    currentExercise,
    selectedOptionId,
    selectedBlankWord,
    matchedIds.length,
    listeningTiles.length,
    listeningText,
    writingText,
    spokenTranscript,
  ]);

  const handleCheck = () => {
    if (!currentExercise) return;

    let isRight = true;

    if (currentExercise.type === 'photo_choice') {
      const opt = currentExercise.options.find((o) => o.id === selectedOptionId);
      isRight = Boolean(opt?.isCorrect);
    } else if (currentExercise.type === 'fill_blank') {
      isRight = selectedBlankWord === currentExercise.correctWord;
    } else if (currentExercise.type === 'matching') {
      isRight = matchedIds.length === currentExercise.pairs.length;
    } else if (currentExercise.type === 'listening_type') {
      const answer =
        currentExercise.mode === 'tiles' ? listeningTiles.join(' ') : listeningText;
      const normUser = normalizeEnglish(answer);
      isRight = currentExercise.acceptedAnswers.some(
        (acc) => normalizeEnglish(acc) === normUser
      );
    } else if (currentExercise.type === 'writing_exercise') {
      if (currentExercise.mode === 'fix' && currentExercise.acceptedAnswers) {
        const normUser = normalizeEnglish(writingText);
        isRight = currentExercise.acceptedAnswers.some(
          (acc) => normalizeEnglish(acc) === normUser
        );
      } else if (currentExercise.mode === 'guided' && currentExercise.rubricKeywords) {
        const lower = writingText.toLowerCase();
        const metCount = currentExercise.rubricKeywords.filter((rk) =>
          rk.patterns.some((p) => lower.includes(p.toLowerCase()))
        ).length;
        isRight = metCount >= Math.max(2, currentExercise.rubricKeywords.length - 1);
      }
    } else if (currentExercise.type === 'speaking_exercise') {
      isRight = spokenPassed;
    }

    setStepCorrect(isRight);
    setChecked(true);

    if (currentExercise.type !== 'video_intro') {
      setGradedResults((prev) => ({ ...prev, [currentExercise.id]: isRight }));
      playFeedbackTone(isRight ? 'success' : 'error', muted);
    }
  };

  const handleMatchPair = (pairId: string) => {
    if (currentExercise?.type !== 'matching') return;
    if (matchedIds.includes(pairId)) return;
    const next = [...matchedIds, pairId];
    setMatchedIds(next);
    if (next.length === currentExercise.pairs.length) {
      setStepCorrect(true);
      setChecked(true);
      setGradedResults((prev) => ({ ...prev, [currentExercise.id]: true }));
    }
  };

  const handleNext = () => {
    if (stepIndex + 1 < totalSteps) {
      setStepIndex((i) => i + 1);
      resetStepInputs();
      return;
    }

    // Compute final score across all graded exercises
    const values = Object.values(gradedResults);
    const totalGraded = values.length;
    const correctCount = values.filter(Boolean).length;
    const scorePct = totalGraded > 0 ? Math.round((correctCount / totalGraded) * 100) : 100;
    const passed = !lesson.isAchievementTest || scorePct >= 70;
    const stars = passed ? lesson.starsReward : Math.round(lesson.starsReward * 0.4);

    setFinalScorePct(scorePct);
    setEarnedStars(stars);
    playFeedbackTone('complete', muted);

    onCompleteLesson(lesson.id, scorePct, stars);
    setPhase('summary');
  };

  const handleRestartLesson = () => {
    setStepIndex(0);
    setGradedResults({});
    resetStepInputs();
    setPhase('exercise');
  };

  // Summary Screen (Screenshot 2)
  if (phase === 'summary') {
    const passedAchievement = !lesson.isAchievementTest || finalScorePct >= 70;

    return (
      <div className="min-h-screen bg-white flex flex-col">
        <header className="h-14 border-b border-slate-100 px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-[#0E3168]">{lesson.titleAr}</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 px-4 py-10 flex flex-col items-center justify-center max-w-xl mx-auto w-full">
          {lesson.isAchievementTest && passedAchievement && (
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#12C474] flex items-center justify-center mb-4">
              <Award className="w-9 h-9" />
            </div>
          )}

          <h1 className="text-3xl font-extrabold text-[#0F1E3A] text-center mb-3">
            {passedAchievement
              ? `أحسنت يا ${progress.learnerName}!`
              : `حاول مرة أخرى يا ${progress.learnerName}`}
          </h1>

          <p className="text-slate-600 text-center max-w-md mb-8 leading-relaxed">
            {lesson.isAchievementTest
              ? passedAchievement
                ? 'تهانينا! لقد اجتزت اختبار الإنجاز للفصل الأول بنجاح وأتممت جميع مهارات الوحدة.'
                : 'تحتاج إلى 70% على الأقل لاجتياز اختبار الإنجاز. راجع المفردات وحاول مجدداً!'
              : `لقد نجحت! لقد انتهيت من درس "${lesson.titleAr}". ما مدى روعة هذا الشعور بالإنجاز؟`}
          </p>

          {/* Metrics Grid (Stars + Score) */}
          <div className="w-full grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs">
              <p className="text-xs font-semibold text-slate-500 mb-2">نجوم</p>
              <div className="flex items-center justify-center gap-1.5 text-2xl font-extrabold text-[#0F1E3A] tabular-nums">
                <Star className="w-6 h-6 text-amber-400 fill-amber-400" />
                <span dir="ltr">+{earnedStars}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs">
              <p className="text-xs font-semibold text-slate-500 mb-2">الدرجة</p>
              <div className="flex items-center justify-center gap-2 text-2xl font-extrabold text-[#0F1E3A] tabular-nums">
                <BarChart3
                  className={`w-6 h-6 ${
                    finalScorePct >= 70 ? 'text-[#12C474]' : 'text-amber-500'
                  }`}
                />
                <span dir="ltr">{finalScorePct}%</span>
              </div>
            </div>
          </div>

          {/* Vocabulary Learned Card */}
          {lesson.vocab.length > 0 && (
            <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <span className="font-en text-xs font-bold tracking-wider text-slate-500 uppercase">
                  VOCABULARY
                </span>
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#0F1E3A] tabular-nums">
                  <BookOpen className="w-4 h-4 text-[#1768E5]" />
                  <span dir="ltr">+{lesson.vocab.length}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {lesson.vocab.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#F6F8FB] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="text-right flex-1">
                      <p dir="ltr" className="font-en font-bold text-[#0F1E3A] text-base text-left">
                        {item.en}
                      </p>
                      <p className="text-sm text-slate-600">{item.ar}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakEnglish(item.en, { gender: item.voiceGender ?? 'male' })
                      }
                      className="w-9 h-9 rounded-full bg-white border border-slate-200 text-[#1768E5] hover:bg-[#EEF5FF] flex items-center justify-center shrink-0 transition-colors"
                      aria-label={`استماع إلى ${item.en}`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 flex items-center justify-between max-w-4xl mx-auto w-full">
          <button
            type="button"
            onClick={handleRestartLesson}
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-[#1768E5] py-2 px-4 rounded-full hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة الدرس</span>
          </button>

          <button
            type="button"
            onClick={() => setPhase('streak')}
            className="h-11 px-10 rounded-full bg-[#1768E5] hover:bg-[#0E54C4] text-white font-bold text-base transition-colors shadow-xs"
          >
            تابع
          </button>
        </footer>
      </div>
    );
  }

  // Daily Streak Screen (Screenshot 1)
  if (phase === 'streak') {
    const activeDayCount = progress.streakDays.filter(Boolean).length;
    const allSixCompleted = UNIT_1_LESSONS.every(
      (l) => progress.lessons[l.id]?.completed
    );

    return (
      <div className="min-h-screen bg-white flex flex-col">
        <main className="flex-1 px-4 py-12 flex flex-col items-center justify-center max-w-xl mx-auto w-full text-center">
          <div className="w-20 h-20 rounded-3xl bg-[#EEF4FF] text-[#1768E5] flex items-center justify-center mb-6 shadow-xs">
            <Flame className="w-11 h-11 fill-[#1768E5] text-[#0E3168]" />
          </div>

          <div className="w-full rounded-2xl border border-slate-200 bg-white px-5 py-6 mb-8 shadow-xs">
            <div className="grid grid-cols-7 gap-2">
              {ARABIC_WEEKDAYS.map((day, idx) => {
                const isDone = progress.streakDays[idx];
                return (
                  <div key={day} className="flex flex-col items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-colors ${
                        isDone
                          ? 'bg-[#12C474] border-[#12C474] text-white'
                          : 'bg-white border-slate-200 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                    <span
                      className={`text-xs ${
                        isDone ? 'font-bold text-[#0F1E3A]' : 'text-slate-500'
                      }`}
                    >
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F1E3A] mb-3">
            {activeDayCount <= 1
              ? 'لقد بدأت وتيرة دراسية للتو.'
              : `رائع! وتيرتك الدراسية ${activeDayCount} أيام متواصلة.`}
          </h2>
          <p className="text-slate-600 text-sm sm:text-base max-w-md">
            ادرس كل يوم لبناء وتيرتك الدراسية وإنشاء عادة تعلّم فعّالة مع منصة Fasla.
          </p>
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 flex items-center justify-end max-w-4xl mx-auto w-full">
          <button
            type="button"
            onClick={() => {
              if (allSixCompleted) {
                setPhase('unit_report');
              } else {
                onExit();
              }
            }}
            className="h-11 px-12 rounded-full bg-[#1768E5] hover:bg-[#0E54C4] text-white font-bold text-base transition-colors"
          >
            تابع
          </button>
        </footer>
      </div>
    );
  }

  // Final Unit 1 Completion Report + WhatsApp Submission Screen
  if (phase === 'unit_report') {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
        <main className="flex-1 px-4 py-10 flex flex-col items-center justify-center max-w-3xl mx-auto w-full">
          <UnitReportCard progress={progress} />
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 flex items-center justify-end max-w-4xl mx-auto w-full">
          <button
            type="button"
            onClick={onExit}
            className="h-11 px-10 rounded-full bg-[#0E3168] hover:bg-[#1768E5] text-white font-bold text-base transition-colors"
          >
            العودة إلى المسار التعليمي
          </button>
        </footer>
      </div>
    );
  }

  // Active Exercise Screen
  if (!currentExercise) return null;

  const isVideoIntro = currentExercise.type === 'video_intro';
  const showDirectContinue = isVideoIntro || checked;

  // Determine feedback highlight phrase & voice gender for bottom bar
  const feedbackPhraseEn =
    currentExercise.type === 'photo_choice' || currentExercise.type === 'fill_blank'
      ? currentExercise.highlightPhraseEn
      : undefined;
  const feedbackPhraseAr =
    currentExercise.type === 'photo_choice' || currentExercise.type === 'fill_blank'
      ? currentExercise.highlightPhraseAr
      : undefined;
  const feedbackVoiceGender: VoiceGender =
    currentExercise.type === 'photo_choice' || currentExercise.type === 'fill_blank'
      ? currentExercise.voiceGender ?? 'male'
      : 'male';

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top Progress Bar */}
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between gap-4 border-b border-slate-100">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="العودة إلى المسار"
            className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="hidden sm:inline text-sm font-bold text-[#0E3168]">
            {lesson.titleAr}
          </span>
        </div>

        {/* Center Emerald Progress Bar */}
        <div className="flex-1 max-w-md h-3 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#12C474] rounded-full transition-all duration-300"
            style={{ width: `${progressBarPct}%` }}
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500 tabular-nums" dir="ltr">
            {stepIndex + 1} / {totalSteps}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
            className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Exercise Canvas */}
      <main className="flex-1 px-4 sm:px-6 py-8 sm:py-10 flex flex-col justify-center">
        {currentExercise.type === 'video_intro' && (
          <VideoIntroStep
            exercise={currentExercise}
            isBookmarked={
              currentExercise.vocabId
                ? progress.bookmarkedVocabIds.includes(currentExercise.vocabId)
                : false
            }
            onToggleBookmark={onToggleBookmark}
          />
        )}

        {currentExercise.type === 'photo_choice' && (
          <PhotoChoiceStep
            exercise={currentExercise}
            selectedOptionId={selectedOptionId}
            checked={checked}
            onSelect={setSelectedOptionId}
          />
        )}

        {currentExercise.type === 'fill_blank' && (
          <FillBlankStep
            exercise={currentExercise}
            selectedWord={selectedBlankWord}
            checked={checked}
            onSelectWord={setSelectedBlankWord}
          />
        )}

        {currentExercise.type === 'matching' && (
          <MatchingStep
            exercise={currentExercise}
            matchedIds={matchedIds}
            onMatchPair={handleMatchPair}
            muted={muted}
          />
        )}

        {currentExercise.type === 'listening_type' && (
          <ListeningTypeStep
            exercise={currentExercise}
            userText={listeningText}
            selectedTiles={listeningTiles}
            checked={checked}
            isCorrect={stepCorrect}
            onChangeText={setListeningText}
            onChangeTiles={setListeningTiles}
          />
        )}

        {currentExercise.type === 'writing_exercise' && (
          <WritingStep
            exercise={currentExercise}
            value={writingText}
            checked={checked}
            isCorrect={stepCorrect}
            onChange={setWritingText}
          />
        )}

        {currentExercise.type === 'speaking_exercise' && (
          <SpeakingStep
            exercise={currentExercise}
            spokenTranscript={spokenTranscript}
            checked={checked}
            onTranscriptUpdate={(text, passed) => {
              setSpokenTranscript(text);
              setSpokenPassed(passed);
            }}
          />
        )}
      </main>

      {/* Bottom Feedback / Action Bar (Matching Screenshots 3 & 6) */}
      <footer
        className={`border-t transition-colors duration-200 ${
          checked
            ? stepCorrect
              ? 'bg-emerald-50/75 border-emerald-200'
              : 'bg-rose-50/75 border-rose-200'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Feedback Explanation Area */}
          {checked ? (
            <div className="flex items-start sm:items-center gap-3.5 w-full sm:w-auto">
              {/* Gauge Icon */}
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  stepCorrect
                    ? 'bg-emerald-100 text-[#0B8F52]'
                    : 'bg-rose-100 text-rose-600'
                }`}
              >
                {stepCorrect ? <Check className="w-6 h-6 stroke-[2.5]" /> : <X className="w-6 h-6" />}
              </div>

              <div className="space-y-1 text-right">
                <p
                  className={`text-base font-extrabold ${
                    stepCorrect ? 'text-[#0B8F52]' : 'text-rose-700'
                  }`}
                >
                  {stepCorrect ? 'لقد نجحت!' : 'لاحظ الإجابة الصحيحة'}
                </p>

                {feedbackPhraseEn && (
                  <div className="inline-flex items-center gap-2 bg-white/90 border border-slate-200 rounded-lg px-3 py-1 my-1">
                    <button
                      type="button"
                      onClick={() =>
                        speakEnglish(feedbackPhraseEn, { gender: feedbackVoiceGender })
                      }
                      className="text-[#1768E5] hover:text-[#0E3168]"
                      aria-label="استماع"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <span dir="ltr" className="font-en font-bold text-sm text-[#0F1E3A]">
                      {feedbackPhraseEn}
                    </span>
                    {feedbackPhraseAr && (
                      <span className="text-xs text-slate-500">· {feedbackPhraseAr}</span>
                    )}
                  </div>
                )}

                {currentExercise.type !== 'video_intro' && (
                  <p className="text-sm text-slate-700 leading-relaxed max-w-xl">
                    {currentExercise.explanationAr}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden sm:block text-sm text-slate-500">
              {isVideoIntro
                ? 'استمع جيداً للنطق قبل المتابعة'
                : currentExercise.type === 'matching'
                ? `طابق جميع البطاقات (${matchedIds.length}/${currentExercise.pairs.length})`
                : 'اختر أو اكتب إجابتك ثم اضغط تحقّق'}
            </div>
          )}

          {/* Primary Action Button */}
          <div className="w-full sm:w-auto flex justify-end shrink-0">
            {showDirectContinue ? (
              <button
                type="button"
                onClick={handleNext}
                className="w-full sm:w-auto h-11 px-11 rounded-full bg-[#1768E5] hover:bg-[#0E54C4] text-white font-bold text-base transition-colors shadow-xs"
              >
                تابع
              </button>
            ) : (
              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheck}
                className="w-full sm:w-auto h-11 px-11 rounded-full bg-[#1768E5] hover:bg-[#0E54C4] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-base transition-colors shadow-xs"
              >
                تحقّق
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
