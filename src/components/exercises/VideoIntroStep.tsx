import React, { useState } from 'react';
import { Lightbulb, Volume2 } from 'lucide-react';
import { VideoIntroExercise } from '../../types/curriculum';
import { MediaVideoCard } from '../MediaVideoCard';
import { speakEnglish } from '../../utils/audio';

interface VideoIntroStepProps {
  exercise: VideoIntroExercise;
  isBookmarked: boolean;
  onToggleBookmark: (vocabId: string) => void;
}

export const VideoIntroStep: React.FC<VideoIntroStepProps> = ({
  exercise,
  isBookmarked,
  onToggleBookmark,
}) => {
  const [showTip, setShowTip] = useState(false);

  return (
    <div className="w-full max-w-[600px] mx-auto flex flex-col items-center">
      <h2 className="text-xl sm:text-2xl font-bold text-[#0F1E3A] text-center mb-6">
        {exercise.instructionAr}
      </h2>

      <MediaVideoCard
        imageSrc={exercise.imageSrc}
        speakerName={exercise.speakerName}
        speakerCity={exercise.speakerCity}
        audioText={exercise.phraseEn}
        voiceGender={exercise.voiceGender}
        autoPlay
        isBookmarked={isBookmarked}
        onToggleBookmark={
          exercise.vocabId ? () => onToggleBookmark(exercise.vocabId!) : undefined
        }
        footerContent={
          <div className="space-y-1.5">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() =>
                  speakEnglish(exercise.phraseEn, { gender: exercise.voiceGender })
                }
                className="p-1.5 rounded-full text-[#1768E5] hover:bg-[#1768E5]/10 transition-colors"
                aria-label="استماع مرة أخرى"
              >
                <Volume2 className="w-5 h-5" />
              </button>
              <p className="font-en text-2xl font-bold text-[#0F1E3A] tracking-tight">
                {exercise.phraseEn}
              </p>
            </div>
            <p className="text-base text-slate-600 font-medium">{exercise.phraseAr}</p>
          </div>
        }
      />

      <div className="w-full max-w-[540px] mt-4">
        <button
          type="button"
          onClick={() => setShowTip((prev) => !prev)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1768E5] hover:text-[#0E3168] transition-colors py-1.5"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{showTip ? 'إخفاء الملاحظة النحوية' : 'ملاحظة نحوية سريعة'}</span>
        </button>

        {showTip && (
          <div className="mt-2 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed">
            {exercise.grammarTipAr}
          </div>
        )}
      </div>
    </div>
  );
};
