import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Send,
  Camera,
  ImagePlus,
  X,
  CheckCircle2,
  AlertCircle,
  BookmarkPlus,
  Clock,
  Zap,
  SwitchCamera,
  Lightbulb,
  RotateCcw,
  Scale,
  Footprints,
  ChevronDown,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { MockFoodItem } from '../data/mockFoodDb';
import { safeFetchJson } from '../utils/safeFetchJson';
import { getMealBalanceTip } from '../utils/mealBalance';

interface NutritionalAIChatCardProps {
  onSaveToAnalytics: (food: MockFoodItem) => void;
  savedFoods?: MockFoodItem[];
}

interface ParsedMealBreakdown {
  name: string;
  sugarSpike: string;
  sugarSpikeLevel: 'Low' | 'Medium' | 'High';
  calories: number;
  carbs: string;
  protein: string;
  fat: string;
  fiber: string;
  good: string;
  bad: string;
  glycemicIndex: number;
  advice?: string;
  imageUrl?: string;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  image?: string;
  time: string;
  parsed?: ParsedMealBreakdown;
  isScanningImage?: boolean;
}

function getTimeContext(): { prompt: string; label: string } {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) {
    return { prompt: 'What did you eat for breakfast?', label: 'Morning' };
  }
  if (hour >= 12 && hour < 15) {
    return { prompt: 'What did you eat for lunch?', label: 'Afternoon' };
  }
  if (hour >= 15 && hour < 20) {
    return { prompt: 'What did you eat for the evening?', label: 'Evening' };
  }
  return { prompt: 'What did you eat for dinner?', label: 'Night' };
}

function normalizeSpikeLevel(value?: string): 'Low' | 'Medium' | 'High' {
  const v = (value || '').toLowerCase();
  if (v.includes('high')) return 'High';
  if (v.includes('low')) return 'Low';
  return 'Medium';
}

export const NutritionalAIChatCard: React.FC<NutritionalAIChatCardProps> = ({
  onSaveToAnalytics,
  savedFoods = [],
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [savedMessageIds, setSavedMessageIds] = useState<Record<string, boolean>>({});
  const [openBalanceTips, setOpenBalanceTips] = useState<Record<string, boolean>>({});
  const [timeContext, setTimeContext] = useState(() => getTimeContext());

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const createInitialGreeting = (): ChatMessage => {
    const ctx = getTimeContext();
    setTimeContext(ctx);
    return {
      id: 'init_ai',
      sender: 'ai',
      text: `${ctx.prompt} Type what you ate, ask a nutrition question, or share a photo using the camera or gallery below.`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  };

  useEffect(() => {
    setMessages([createInitialGreeting()]);
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isAnalyzing]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const startCamera = async (overrideMode?: 'environment' | 'user') => {
    const activeFacing = overrideMode || facingMode;
    setCameraError(null);
    setIsCameraActive(true);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: activeFacing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError(
        'Camera access is unavailable or was denied. You can upload a meal photo from your gallery instead.'
      );
      setIsCameraActive(false);
    }
  };

  const toggleCameraFacing = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    void startCamera(nextMode);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      stopCamera();
      void submitMessage('', dataUrl);
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachedImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const submitMessage = async (overrideText?: string, overrideImage?: string | null) => {
    if (isAnalyzing) return;
    const userPrompt = (overrideText !== undefined ? overrideText : inputText).trim();
    const imageToSend = overrideImage !== undefined ? overrideImage : attachedImage;

    if (!userPrompt && !imageToSend) return;

    const userMsgId = `usr_${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: userPrompt || 'Analyze this meal photo',
      image: imageToSend || undefined,
      time: nowTime,
      isScanningImage: Boolean(imageToSend),
    };

    const historySnapshot = messages.slice(-6).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (overrideText === undefined) setInputText('');
    if (overrideImage === undefined) setAttachedImage(null);
    setCameraError(null);
    setIsAnalyzing(true);

    try {
      if (imageToSend && !userPrompt) {
        const visionPayload = await safeFetchJson<{
          success: boolean;
          data?: MockFoodItem & { confidence?: number };
          error?: string;
        }>('/api/analyze-meal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: imageToSend,
            fileName: 'Meal Photo',
          }),
        });

        if (!visionPayload.data) {
          throw new Error(visionPayload.error || 'Unable to analyze meal photo.');
        }

        const d = visionPayload.data;
        const spikeLevel = normalizeSpikeLevel(d.sugarSpikeLevel);

        const parsed: ParsedMealBreakdown = {
          name: d.name || 'Recognized Meal',
          sugarSpikeLevel: spikeLevel,
          sugarSpike: `${spikeLevel} (GI ~${d.glycemicIndex ?? 35})`,
          calories: Math.round(Number(d.calories) || 350),
          protein: d.protein || '18g',
          carbs: d.carbs || '35g',
          fat: d.fat || '12g',
          fiber: d.fiber || '5g',
          good: d.good || 'Balanced nutrient profile',
          bad: d.bad || 'None',
          glycemicIndex: Math.round(Number(d.glycemicIndex) || 35),
          advice: d.advice,
          imageUrl: imageToSend,
        };

        setMessages((prev) => [
          ...prev.map((m) => (m.id === userMsgId ? { ...m, isScanningImage: false } : m)),
          {
            id: `ai_${Date.now()}`,
            sender: 'ai',
            text: `Identified ${parsed.name}`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            parsed,
          },
        ]);
      } else {
        const chatPayload = await safeFetchJson<{
          success: boolean;
          text: string;
          parsed?: {
            name: string;
            sugarSpike: string;
            sugarSpikeLevel?: string;
            calories: number;
            carbs: string;
            protein: string;
            fat: string;
            fiber?: string;
            good?: string;
            bad?: string;
            glycemicIndex?: number;
            advice?: string;
          };
          error?: string;
        }>('/api/chat-nutrition', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userPrompt,
            image: imageToSend,
            localTime: new Date().toISOString(),
            history: historySnapshot,
          }),
        });

        let parsed: ParsedMealBreakdown | undefined;
        if (chatPayload.parsed) {
          const spikeLevel = normalizeSpikeLevel(
            chatPayload.parsed.sugarSpikeLevel || chatPayload.parsed.sugarSpike
          );
          parsed = {
            name: chatPayload.parsed.name,
            sugarSpike: chatPayload.parsed.sugarSpike,
            sugarSpikeLevel: spikeLevel,
            calories: chatPayload.parsed.calories,
            carbs: chatPayload.parsed.carbs,
            protein: chatPayload.parsed.protein,
            fat: chatPayload.parsed.fat,
            fiber: chatPayload.parsed.fiber || '4g',
            good:
              chatPayload.parsed.good ||
              (spikeLevel === 'Low'
                ? 'Steady glucose release & balanced nutrients'
                : 'Provides rapid cellular energy'),
            bad:
              chatPayload.parsed.bad ||
              (spikeLevel === 'High'
                ? 'Higher glycemic load — may elevate blood sugar quickly'
                : spikeLevel === 'Medium'
                ? 'Moderate glycemic load'
                : 'None'),
            glycemicIndex:
              chatPayload.parsed.glycemicIndex ??
              (spikeLevel === 'High' ? 72 : spikeLevel === 'Low' ? 28 : 50),
            advice: chatPayload.parsed.advice,
            imageUrl: imageToSend || undefined,
          };
        }

        setMessages((prev) => [
          ...prev.map((m) => (m.id === userMsgId ? { ...m, isScanningImage: false } : m)),
          {
            id: `ai_${Date.now()}`,
            sender: 'ai',
            text: chatPayload.text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            parsed,
          },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev.map((m) => (m.id === userMsgId ? { ...m, isScanningImage: false } : m)),
        {
          id: `ai_err_${Date.now()}`,
          sender: 'ai',
          text: err?.message || 'Unable to complete meal analysis. Please try again.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveParsedMeal = (msgId: string, parsed: ParsedMealBreakdown) => {
    confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.8 },
      colors: ['#34d399', '#f472b6', '#38bdf8', '#fbbf24'],
    });

    const foodItem: MockFoodItem = {
      id: `meal_${Date.now()}`,
      name: parsed.name,
      calories: parsed.calories,
      protein: parsed.protein,
      carbs: parsed.carbs,
      fat: parsed.fat,
      fiber: parsed.fiber,
      good: parsed.good,
      bad: parsed.bad,
      glycemicIndex: parsed.glycemicIndex,
      sugarSpikeLevel: parsed.sugarSpikeLevel,
      advice: parsed.advice,
      imageUrl: parsed.imageUrl,
    };

    setSavedMessageIds((prev) => ({ ...prev, [msgId]: true }));
    onSaveToAnalytics(foodItem);
  };

  const handleResetChat = () => {
    stopCamera();
    setAttachedImage(null);
    setCameraError(null);
    setSavedMessageIds({});
    setOpenBalanceTips({});
    setMessages([createInitialGreeting()]);
  };

  const toggleBalanceTip = (msgId: string) => {
    setOpenBalanceTips((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const quickTapChips = React.useMemo(() => {
    const seen = new Set<string>();
    const recentItems: Array<{ label: string; prompt: string; isRecent?: boolean }> = [];

    for (const item of savedFoods) {
      const cleanName = item.name?.trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      recentItems.push({
        label: cleanName,
        prompt: `Analyze ${cleanName} again and suggest a portion or pairing tip`,
        isRecent: true,
      });
      if (recentItems.length >= 3) break;
    }

    const defaultPrompts: Array<{ label: string; prompt: string; isRecent?: boolean }> = [
      { label: 'Oatmeal with berries', prompt: 'I ate oatmeal with blueberries and chia seeds' },
      { label: 'Chicken & quinoa bowl', prompt: 'I ate a grilled chicken and quinoa bowl with greens' },
      { label: 'Iced latte & croissant', prompt: 'I had an iced latte and a butter croissant' },
      { label: 'High-protein snack ideas', prompt: 'Suggest 3 quick high-protein snacks that keep blood sugar steady' },
      { label: 'Steady blood sugar tip', prompt: 'How can I reduce a blood sugar spike after a carb-heavy meal?' },
    ].filter((p) => !seen.has(p.label.toLowerCase()));

    return [...recentItems, ...defaultPrompts].slice(0, 6);
  }, [savedFoods]);

  return (
    <div className="w-full glyco-card rounded-3xl p-5 sm:p-7 overflow-hidden">
      {/* Ambient soft mint and blush lighting */}
      <div className="animate-aura-breathe absolute -top-24 -right-24 w-80 h-80 bg-emerald-300/25 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="animate-aura-breathe absolute -bottom-24 -left-24 w-80 h-80 bg-rose-300/20 dark:bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Unified Card Header */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-neutral-200/80 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500/25 to-teal-400/25 border border-emerald-300/70 dark:border-emerald-500/45 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shadow-[0_0_22px_-4px_rgba(52,211,153,0.45)]">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#1C2E1E] dark:text-white">
              Meal &amp; Nutrition Chat
            </h2>
            <p className="text-xs text-neutral-500 dark:text-slate-400">
              Type what you ate, ask nutrition questions, capture a photo, or upload from your gallery
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/80 dark:bg-slate-800 border border-neutral-200/90 dark:border-slate-700 text-xs text-neutral-700 dark:text-slate-200 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="font-medium">{timeContext.label}</span>
          </div>

          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="px-3 py-1.5 rounded-2xl bg-white/80 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-neutral-200/90 dark:border-slate-700 text-xs font-medium text-neutral-600 dark:text-slate-200 hover:text-neutral-900 dark:hover:text-white flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="Start new conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Camera Error Notice */}
      {cameraError && (
        <div className="relative z-10 mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{cameraError}</span>
          </div>
          <button
            type="button"
            onClick={() => setCameraError(null)}
            className="text-rose-500 hover:text-rose-800 dark:hover:text-rose-200 cursor-pointer"
            aria-label="Dismiss camera error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Inline Camera Viewfinder (opens inside the unified card when Camera button is clicked) */}
      <AnimatePresence>
        {isCameraActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="relative z-10 mb-5 rounded-3xl overflow-hidden bg-neutral-950 shadow-xl border border-neutral-800"
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-72 sm:h-80 object-cover"
            />

            {/* Viewfinder Frame */}
            <div className="absolute inset-6 sm:inset-8 border border-white/25 rounded-2xl pointer-events-none flex items-center justify-center">
              <div className="w-8 h-8 border-t-2 border-l-2 border-emerald-400 rounded-tl-lg absolute top-2 left-2" />
              <div className="w-8 h-8 border-t-2 border-r-2 border-emerald-400 rounded-tr-lg absolute top-2 right-2" />
              <div className="w-8 h-8 border-b-2 border-l-2 border-emerald-400 rounded-bl-lg absolute bottom-2 left-2" />
              <div className="w-8 h-8 border-b-2 border-r-2 border-emerald-400 rounded-br-lg absolute bottom-2 right-2" />
              <span className="text-xs text-white bg-black/55 px-3 py-1 rounded-full backdrop-blur-md">
                Frame your meal inside the viewfinder
              </span>
            </div>

            {/* Camera Controls */}
            <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-5 z-20">
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2 rounded-xl bg-black/65 hover:bg-black/85 text-white text-xs font-medium backdrop-blur-md border border-white/20 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={capturePhoto}
                className="w-14 h-14 rounded-full border-4 border-white bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center text-white shadow-xl active:scale-90 transition-transform cursor-pointer"
                title="Capture photo"
                aria-label="Capture photo"
              >
                <Camera className="w-6 h-6" />
              </button>

              <button
                type="button"
                onClick={toggleCameraFacing}
                className="w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md border border-white/20 transition-colors cursor-pointer"
                title="Switch camera"
                aria-label="Switch camera"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Conversation Flow */}
      <div
        ref={messagesContainerRef}
        className="relative z-10 space-y-4 max-h-[460px] overflow-y-auto pr-1 pb-2"
      >
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          const isSaved = Boolean(savedMessageIds[msg.id]);

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-2xl rounded-2xl p-4 sm:p-5 text-xs sm:text-sm ${
                  isUser
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-tr-none glow-cta-emerald'
                    : 'bg-white/95 dark:bg-slate-800/90 border border-neutral-200/90 dark:border-slate-700/80 text-neutral-800 dark:text-slate-100 rounded-tl-none glyco-tile'
                }`}
              >
                {/* User photo thumbnail with live green laser scan sweep while analyzing */}
                {msg.image && (
                  <div className="relative mb-2.5 rounded-xl overflow-hidden border border-white/25 max-h-56">
                    <img
                      src={msg.image}
                      alt="Meal photo"
                      className="w-full max-h-56 object-cover"
                    />
                    {msg.isScanningImage && (
                      <motion.div
                        initial={{ top: '0%' }}
                        animate={{ top: ['0%', '94%', '0%'] }}
                        transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                        className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_16px_#34d399]"
                      />
                    )}
                  </div>
                )}

                {msg.parsed ? (
                  <div className="space-y-3.5">
                    {/* Dish Title & Calories */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-slate-700/70">
                      <div>
                        <div className="text-[11px] font-medium text-neutral-500 dark:text-slate-400">
                          Meal Identified
                        </div>
                        <h3 className="text-base sm:text-lg font-semibold text-[#1C2E1E] dark:text-white">
                          {msg.parsed.name}
                        </h3>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <div className="text-xl sm:text-2xl font-bold text-[#1C2E1E] dark:text-white tabular-nums">
                          {msg.parsed.calories}{' '}
                          <span className="text-xs font-medium text-neutral-500 dark:text-slate-400">kcal</span>
                        </div>
                      </div>
                    </div>

                    {/* Blood Sugar / Glycemic Impact Highlight */}
                    <div
                      className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                        msg.parsed.sugarSpikeLevel === 'Low'
                          ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200'
                          : msg.parsed.sugarSpikeLevel === 'High'
                          ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200'
                          : 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      <Zap
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          msg.parsed.sugarSpikeLevel === 'Low'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : msg.parsed.sugarSpikeLevel === 'High'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <div>
                        <div className="font-bold text-xs">
                          Blood Sugar Impact: {msg.parsed.sugarSpikeLevel}
                        </div>
                        <p className="text-[11px] opacity-90 mt-0.5">{msg.parsed.sugarSpike}</p>
                      </div>
                    </div>

                    {/* Macros Grid */}
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-slate-900/70 border border-neutral-100 dark:border-slate-700/70">
                        <span className="text-[10px] text-neutral-500 dark:text-slate-400 font-semibold block uppercase">
                          Protein
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {msg.parsed.protein}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-slate-900/70 border border-neutral-100 dark:border-slate-700/70">
                        <span className="text-[10px] text-neutral-500 dark:text-slate-400 font-semibold block uppercase">
                          Carbs
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-neutral-800 dark:text-slate-100 tabular-nums">
                          {msg.parsed.carbs}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-slate-900/70 border border-neutral-100 dark:border-slate-700/70">
                        <span className="text-[10px] text-neutral-500 dark:text-slate-400 font-semibold block uppercase">
                          Fat
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-neutral-800 dark:text-slate-100 tabular-nums">
                          {msg.parsed.fat}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-slate-900/70 border border-neutral-100 dark:border-slate-700/70">
                        <span className="text-[10px] text-neutral-500 dark:text-slate-400 font-semibold block uppercase">
                          Fiber
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {msg.parsed.fiber}
                        </span>
                      </div>
                    </div>

                    {/* Good Nutrients (Mint Green) vs Cautionary Notes (Blush Pink) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-700/50 glow-mint space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Good Nutrients</span>
                        </div>
                        <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">{msg.parsed.good}</p>
                      </div>

                      <div className="p-3 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/50 glow-blush space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400" />
                          <span>Cautionary Notes</span>
                        </div>
                        <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
                          {msg.parsed.bad === 'None'
                            ? 'None — balanced profile'
                            : msg.parsed.bad}
                        </p>
                      </div>
                    </div>

                    {/* Concise Metabolic Advice */}
                    {msg.parsed.advice && (
                      <div className="p-2.5 rounded-xl bg-teal-50/75 dark:bg-teal-950/35 border border-teal-200/70 dark:border-teal-800/50 flex items-start gap-2 text-xs text-teal-900 dark:text-teal-200">
                        <Lightbulb className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{msg.parsed.advice}</span>
                      </div>
                    )}

                    {/* Balance Tip & Save to Analytics Row */}
                    {(() => {
                      const isTipOpen = Boolean(openBalanceTips[msg.id]);
                      const balanceTip = getMealBalanceTip(msg.parsed!);

                      return (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              aria-expanded={isTipOpen}
                              onClick={() => toggleBalanceTip(msg.id)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
                                isTipOpen
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 glow-mint'
                                  : 'bg-white/90 dark:bg-slate-900/80 hover:bg-emerald-50/80 dark:hover:bg-slate-800 text-neutral-700 dark:text-slate-200 border-neutral-200/90 dark:border-slate-700'
                              }`}
                            >
                              <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Balance Tip</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                  isTipOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              disabled={isSaved}
                              onClick={() => handleSaveParsedMeal(msg.id, msg.parsed!)}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                                isSaved
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 shadow-[0_0_16px_-4px_rgba(52,211,153,0.4)] cursor-default'
                                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white glow-cta-emerald active:scale-95'
                              }`}
                            >
                              {isSaved ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Saved to Analytics</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="w-3.5 h-3.5" />
                                  <span>Save to Analytics</span>
                                </>
                              )}
                            </button>
                          </div>

                          <AnimatePresence initial={false}>
                            {isTipOpen && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-50/90 via-white/90 to-rose-50/60 dark:from-emerald-950/45 dark:via-slate-900/90 dark:to-rose-950/35 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[#1C2E1E] dark:text-white flex items-center gap-1.5">
                                      <Footprints className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
                                      <span>{balanceTip.headline}</span>
                                    </span>
                                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                      +{balanceTip.walkMinutes} min walk · {balanceTip.targetCurve} curve
                                    </span>
                                  </div>
                                  <p className="text-xs text-neutral-700 dark:text-slate-300 leading-relaxed">
                                    {balanceTip.suggestion}
                                  </p>
                                  <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 pt-1.5 border-t border-emerald-200/60 dark:border-emerald-800/50 tabular-nums">
                                    {balanceTip.estimatedShift}
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                )}
              </div>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-1 px-1">{msg.time}</span>
            </motion.div>
          );
        })}

        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-white/90 dark:bg-slate-800 border border-neutral-200 dark:border-slate-700 text-xs text-neutral-700 dark:text-slate-200 w-fit shadow-xs"
          >
            <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span>Analyzing nutrients, calories &amp; blood sugar impact...</span>
          </motion.div>
        )}
      </div>

      {/* Attached Gallery Photo Preview */}
      {attachedImage && (
        <div className="relative z-10 mt-3 pt-3 border-t border-neutral-200/70 dark:border-slate-800 flex items-center gap-3">
          <div className="relative inline-block">
            <img
              src={attachedImage}
              alt="Selected meal"
              className="w-16 h-16 rounded-xl object-cover border border-emerald-300 dark:border-emerald-700 shadow-xs"
            />
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-500 text-white hover:bg-rose-600 cursor-pointer shadow-xs"
              aria-label="Remove attached photo"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <div className="text-xs text-neutral-600 dark:text-slate-300">
            <p className="font-medium text-[#1C2E1E] dark:text-white">Meal photo ready</p>
            <p className="text-[11px] text-neutral-500 dark:text-slate-400">
              Add an optional note or press Send to analyze.
            </p>
          </div>
        </div>
      )}

      {/* Quick-Tap Meal Chips Row directly above the unified chat composer */}
      <div className="relative z-10 mt-4 pt-3 border-t border-neutral-200/70 dark:border-slate-800/80">
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2"
          aria-label="Quick meal and nutrition prompts"
        >
          {quickTapChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isAnalyzing}
              onClick={() => void submitMessage(chip.prompt)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                chip.isRecent
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/50 hover:bg-emerald-100/90 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-700/60'
                  : 'bg-white/85 dark:bg-slate-800/80 hover:bg-emerald-50 dark:hover:bg-slate-700 text-neutral-700 dark:text-slate-200 hover:text-emerald-800 dark:hover:text-emerald-300 border-neutral-200/90 dark:border-slate-700'
              }`}
            >
              {chip.isRecent ? `Recent: ${chip.label}` : chip.label}
            </button>
          ))}
        </div>

        {/* Unified Chat Input Bar: Camera + Gallery Upload + Text Input + Send */}
        <div className="flex items-center gap-2 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryUpload}
            className="hidden"
          />

        {/* 1. Camera Capture Button */}
        <button
          type="button"
          onClick={() => (isCameraActive ? stopCamera() : void startCamera())}
          disabled={isAnalyzing}
          className={`p-2.5 rounded-2xl border transition-colors cursor-pointer shadow-xs shrink-0 ${
            isCameraActive
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 border-neutral-200 dark:border-slate-700'
          }`}
          title="Capture meal photo with camera"
          aria-label="Capture meal photo with camera"
        >
          <Camera className="w-4 h-4" />
        </button>

        {/* 2. Gallery Upload Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isAnalyzing}
          className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-neutral-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 border border-neutral-200 dark:border-slate-700 transition-colors cursor-pointer shadow-xs shrink-0"
          title="Upload food photo from gallery"
          aria-label="Upload food photo from gallery"
        >
          <ImagePlus className="w-4 h-4" />
        </button>

        {/* 3. Text Input + Send Button */}
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="What did you eat? Type a meal or ask a question..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void submitMessage();
              }
            }}
            disabled={isAnalyzing}
            className="w-full px-4 py-2.5 rounded-2xl bg-white/95 dark:bg-slate-800/90 border border-neutral-200 dark:border-slate-700 text-xs sm:text-sm text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-slate-400 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-400 focus:shadow-[0_0_24px_-4px_rgba(16,185,129,0.35)] transition-all shadow-inner"
          />
        </div>

        <button
          type="button"
          onClick={() => void submitMessage()}
          disabled={isAnalyzing || (!inputText.trim() && !attachedImage)}
          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 text-white text-xs sm:text-sm font-semibold glow-cta-emerald transition-all cursor-pointer disabled:cursor-not-allowed shrink-0 flex items-center gap-1.5"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
        </div>
      </div>
    </div>
  );
};
