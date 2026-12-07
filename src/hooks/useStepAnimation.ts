import { useState, useEffect, useCallback } from 'react';

export function useStepAnimation(totalSteps: number, baseIntervalMs = 1700) {
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setStep((prev) => {
        if (prev >= totalSteps - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, baseIntervalMs / speed);

    return () => window.clearInterval(id);
  }, [isPlaying, totalSteps, baseIntervalMs, speed]);

  const togglePlay = useCallback(() => {
    setStep((prev) => {
      if (prev >= totalSteps - 1 && !isPlaying) {
        return 0;
      }
      return prev;
    });
    setIsPlaying((p) => !p);
  }, [isPlaying, totalSteps]);

  const stepForward = useCallback(() => {
    setIsPlaying(false);
    setStep((prev) => Math.min(totalSteps - 1, prev + 1));
  }, [totalSteps]);

  const stepBack = useCallback(() => {
    setIsPlaying(false);
    setStep((prev) => Math.max(0, prev - 1));
  }, []);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setStep(0);
  }, []);

  const cycleSpeed = useCallback(() => {
    setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : s === 2 ? 0.5 : 1));
  }, []);

  return {
    step,
    setStep,
    isPlaying,
    setIsPlaying,
    speed,
    togglePlay,
    stepForward,
    stepBack,
    reset,
    cycleSpeed,
  };
}
