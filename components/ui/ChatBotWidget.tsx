'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useChat } from 'ai/react';
import { 
  X, Send, Bot, Sparkles, 
  Package, DollarSign, MapPin, Clock, MessageCircle, 
  ChevronRight, ExternalLink, RotateCcw, User, Mail, Phone, Headset, ArrowRight, Lock
} from 'lucide-react';
import Image from 'next/image';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/context/LanguageContext';
import { useChristmasSeason } from '@/lib/holiday';
import { SantaHatSvg } from '@/components/ui/ChristmasDecor';

const AnimatedRobotFace = ({
  isHovered = false,
  isPatriotic = false,
}: {
  isHovered?: boolean;
  isPatriotic?: boolean;
}) => {
  const isChristmas = useChristmasSeason();
  const faceRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 18, stiffness: 320, mass: 0.36 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  // Smooth 3D parallax mouse tracking for visor and LED capsule eyes
  const headX = useTransform(smoothX, [-1, 1], [-3, 3]);
  const headY = useTransform(smoothY, [-1, 1], [-2.5, 2.5]);
  const visorX = useTransform(smoothX, [-1, 1], [-2.5, 2.5]);
  const visorY = useTransform(smoothY, [-1, 1], [-2, 2]);
  const eyeX = useTransform(smoothX, [-1, 1], [-6.5, 6.5]);
  const eyeY = useTransform(smoothY, [-1, 1], [-4.5, 4.5]);

  useEffect(() => {
    let rafId: number | null = null;
    let lastClientX = 0;
    let lastClientY = 0;

    const updateMousePosition = () => {
      rafId = null;
      const centerX = window.innerWidth - 52;
      const centerY = window.innerHeight - 52;

      const deltaX = lastClientX - centerX;
      const deltaY = lastClientY - centerY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      const maxDistance = 650;
      const normalizedDist = Math.min(distance / maxDistance, 1);

      const angle = Math.atan2(deltaY, deltaX);
      mouseX.set(Math.cos(angle) * normalizedDist);
      mouseY.set(Math.sin(angle) * normalizedDist);
    };

    const handleMouseMove = (e: MouseEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateMousePosition);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [mouseX, mouseY]);

  // Edición 3D Mes Patrio (Costa Rica 🇨🇷) hasta el 20 de Septiembre
  if (isPatriotic) {
    return (
      <motion.div
        ref={faceRef}
        animate={isHovered ? {
          y: [0, -7, -2, -6, 0],
          rotate: [0, -5, 5, -3, 0],
          scale: 1.12,
        } : {
          y: [0, -3.5, 0],
          rotate: [0, 1.8, -1.8, 0],
          scale: 1,
        }}
        transition={isHovered ? {
          duration: 0.9,
          repeat: Infinity,
          ease: "easeInOut",
        } : {
          duration: 3.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] flex items-center justify-center relative filter drop-shadow-[0_10px_22px_rgba(0,0,0,0.25)] select-none"
      >
        <Image
          src="/bot-patrio.png"
          alt="Clari AI - Costa Rica Mes Patrio"
          width={160}
          height={140}
          className="w-full h-full object-contain pointer-events-none"
          priority
        />
      </motion.div>
    );
  }

  // Versión Ejecutiva Minimalista Mejorada (Orb 3D limpio con seguimiento fluido del mouse)
  return (
    <motion.div
      ref={faceRef}
      style={{ x: headX, y: headY }}
      animate={isHovered ? {
        y: [0, -7, -2, -5, 0],
        rotate: [0, -4, 4, -2, 0],
        scale: [1, 1.1, 1.07],
      } : {
        y: [0, -2.5, 0],
        rotate: 0,
        scale: 1,
      }}
      transition={isHovered ? {
        duration: 1.15,
        repeat: Infinity,
        repeatType: "reverse",
        ease: "easeInOut",
      } : {
        duration: 3,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-b from-gray-50 to-gray-200 shadow-[0_12px_35px_rgba(18,67,94,0.35)] flex items-center justify-center relative border-2 border-white select-none"
    >
      {/* Gorrito navideño sutil sobre el orbe de Clari AI */}
      {isChristmas && (
        <SantaHatSvg className="pointer-events-none absolute -top-4 -right-2 w-9 h-9 z-30 rotate-12 drop-shadow-md" />
      )}
      <div className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center">
      {/* Outer Multi-color JRS Halo Ring - GPU CSS Spin */}
      <div
        style={{
          willChange: 'transform',
          animation: `gpu-spin-cw ${isHovered ? '1.6s' : '5.5s'} linear infinite`,
        }}
        className={`absolute w-[150%] h-[150%] bg-[conic-gradient(from_0deg,transparent,#12435E,#F9B233,#ED3B4A,transparent)] opacity-95 transition-transform duration-300 ${
          isHovered ? 'scale-125' : 'scale-105'
        }`}
      />

      {/* Clean 3D White Inner Sphere */}
      <div className="absolute inset-1 rounded-full bg-gradient-to-b from-white via-white to-slate-100 z-0" />

      {/* Sleek Glass Visor with 3D Parallax */}
      <motion.div
        style={{ x: visorX, y: visorY }}
        className="absolute w-[78%] h-[62%] bg-gradient-to-b from-[#102030] via-[#09121B] to-black rounded-[2rem] flex items-center justify-center gap-2 shadow-inner overflow-hidden border border-slate-700/50 z-10"
      >
        {/* Top Specular Glass Reflection */}
        <div className="absolute top-0 left-1/4 right-1/4 h-1/2 bg-gradient-to-b from-white/25 to-transparent rounded-full blur-[1px] pointer-events-none" />

        {/* Clean Glowing Capsule LED Eyes that Track the Mouse */}
        <motion.div style={{ x: eyeX, y: eyeY }} className="flex items-center gap-2.5 relative z-10">
          {/* Left Eye */}
          <motion.div
            animate={isHovered ? {
              scaleY: [1, 0.15, 1.22, 0.92, 1.12],
              scaleX: [1, 1.12, 0.92, 1.1, 1],
            } : {
              scaleY: [1, 0.1, 1, 1, 1],
              scaleX: 1,
            }}
            transition={isHovered ? {
              duration: 1.15,
              repeat: Infinity,
              times: [0, 0.1, 0.3, 0.6, 1],
            } : {
              duration: 3.5,
              repeat: Infinity,
              times: [0, 0.05, 0.1, 0.5, 1],
            }}
            className={`w-2.5 h-3.5 rounded-full transition-all duration-300 ${
              isHovered
                ? 'bg-amber-300 shadow-[0_0_15px_rgba(249,178,51,1)]'
                : 'bg-brand-yellow shadow-[0_0_9px_rgba(249,178,51,0.95)]'
            }`}
          />

          {/* Right Eye */}
          <motion.div
            animate={isHovered ? {
              scaleY: [1, 0.15, 1.22, 0.92, 1.12],
              scaleX: [1, 1.12, 0.92, 1.1, 1],
            } : {
              scaleY: [1, 0.1, 1, 1, 1],
              scaleX: 1,
            }}
            transition={isHovered ? {
              duration: 1.15,
              repeat: Infinity,
              times: [0, 0.1, 0.3, 0.6, 1],
            } : {
              duration: 3.5,
              repeat: Infinity,
              times: [0, 0.05, 0.1, 0.5, 1],
            }}
            className={`w-2.5 h-3.5 rounded-full transition-all duration-300 ${
              isHovered
                ? 'bg-amber-300 shadow-[0_0_15px_rgba(249,178,51,1)]'
                : 'bg-brand-yellow shadow-[0_0_9px_rgba(249,178,51,0.95)]'
            }`}
          />
        </motion.div>
      </motion.div>
      </div>
    </motion.div>
  );
};

interface SyncedChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'agent' | 'system';
  senderName?: string;
  content: string;
  createdAt: string;
}

function hasCompleteLeadData(name: string, email: string, phone: string): boolean {
  const n = (name || '').trim();
  const e = (email || '').trim().toLowerCase();
  const p = (phone || '').replace(/\D/g, '');
  if (!n || n.length < 2 || n.toLowerCase() === 'visitante web') return false;
  if (!e || e === 'sin-correo@jrscargocr.com' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return false;
  if (p.length < 7) return false;
  return true;
}

export default function ChatBotWidget() {
  const { t, language } = useLanguage();
  const isEn = language === 'en';

  const [isOpen, setIsOpen] = useState(false);
  const [isTriggerHovered, setIsTriggerHovered] = useState(false);
  const [isPatriotic, setIsPatriotic] = useState(false);

  // User details for Bot Leads & Live Chat in Admin Panel (all 3 required)
  const [sessionId, setSessionId] = useState('');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);

  // Live Agent Takeover State
  const [chatMode, setChatMode] = useState<'bot' | 'agent' | 'closed'>('bot');
  const [takenByAgent, setTakenByAgent] = useState<string>('');
  const [agentMessages, setAgentMessages] = useState<SyncedChatMessage[]>([]);
  const [isSendingToAgent, setIsSendingToAgent] = useState(false);

  const quickActions = [
    { id: 'tarifas', label: t.chat.faqRates, icon: DollarSign, query: t.chat.faqRatesQuery },
    { id: 'tracking', label: t.chat.faqTracking, icon: Package, query: t.chat.faqTrackingQuery },
    { id: 'casillero', label: t.chat.faqLocker, icon: MapPin, query: t.chat.faqLockerQuery },
    { id: 'tiempos', label: t.chat.faqTimes, icon: Clock, query: t.chat.faqTimesQuery },
  ];

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    setInput,
    isLoading,
    error,
    setMessages,
    append,
  } = useChat({
    maxSteps: 4,
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSyncedSignatureRef = useRef<string>('');

  useEffect(() => {
    const now = new Date();
    if (now.getMonth() === 8 && now.getDate() <= 20) {
      setIsPatriotic(true);
    }

    if (typeof window !== 'undefined') {
      let savedSessionId = localStorage.getItem('clari_session_id') || '';
      if (!savedSessionId) {
        savedSessionId = `clari-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        localStorage.setItem('clari_session_id', savedSessionId);
      }
      setSessionId(savedSessionId);

      const savedName = localStorage.getItem('clari_lead_name') || '';
      const savedEmail = localStorage.getItem('clari_lead_email') || '';
      const savedPhone = localStorage.getItem('clari_lead_phone') || '';

      if (savedName && savedName.toLowerCase() !== 'visitante web') setUserName(savedName);
      if (savedEmail && savedEmail.toLowerCase() !== 'sin-correo@jrscargocr.com') setUserEmail(savedEmail);
      if (savedPhone) setUserPhone(savedPhone);

      // Only mark as registered if ALL 3 fields (name, email, phone) are complete and valid
      if (hasCompleteLeadData(savedName, savedEmail, savedPhone)) {
        setIsRegistered(true);
      } else {
        setIsRegistered(false);
      }
    }
  }, []);

  // Sync AI conversation messages to /api/bot-sessions ONLY after user is registered AND has sent messages
  useEffect(() => {
    if (!isRegistered || !sessionId || isLoading) return;
    if (!hasCompleteLeadData(userName, userEmail, userPhone)) return;
    if (chatMode === 'agent') return;
    if (messages.length === 0) return;

    const lastMsg = messages[messages.length - 1];
    const signature = `${messages.length}:${lastMsg?.id || ''}:${(lastMsg?.content || '').length}`;
    if (signature === lastSyncedSignatureRef.current) return;

    lastSyncedSignatureRef.current = signature;
    const formatted: SyncedChatMessage[] = messages.map((m, idx) => ({
      id: m.id || `msg-${idx}`,
      role: m.role === 'user' ? 'user' : 'assistant',
      senderName: m.role === 'user' ? userName : 'Clari AI',
      content: m.content,
      createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
    }));

    fetch('/api/bot-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sync_messages',
        sessionId,
        name: userName.trim(),
        email: userEmail.trim().toLowerCase(),
        phone: userPhone.trim(),
        messages: formatted,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.session) {
          if (data.session.mode) setChatMode(data.session.mode);
          if (data.session.takenBy) setTakenByAgent(data.session.takenBy);
          if (Array.isArray(data.session.messages)) {
            setAgentMessages(data.session.messages);
          }
        }
      })
      .catch(() => {});
  }, [messages, isLoading, isRegistered, sessionId, userName, userEmail, userPhone, chatMode]);

  // Poll /api/bot-sessions while chat is open to detect live agent takeover & receive agent messages
  useEffect(() => {
    if (!isOpen || !isRegistered || !sessionId) return;
    if (messages.length === 0 && agentMessages.length === 0 && chatMode === 'bot') return;

    const checkSession = async () => {
      try {
        const res = await fetch(`/api/bot-sessions?sessionId=${encodeURIComponent(sessionId)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.session) {
          setChatMode(data.session.mode || 'bot');
          setTakenByAgent(data.session.takenBy || '');
          if (Array.isArray(data.session.messages)) {
            setAgentMessages(data.session.messages);
          }
        }
      } catch {
        // Ignore polling errors
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 3000);
    return () => clearInterval(interval);
  }, [isOpen, isRegistered, sessionId, messages.length, agentMessages.length, chatMode]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, agentMessages, isLoading, isOpen]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    const trimmedName = userName.trim();
    const trimmedEmail = userEmail.trim().toLowerCase();
    const trimmedPhone = userPhone.trim();

    if (!trimmedName || trimmedName.length < 2 || trimmedName.toLowerCase() === 'visitante web') {
      setRegisterError(
        isEn ? 'Please enter your full name' : 'Por favor ingresa tu nombre completo'
      );
      return;
    }
    if (
      !trimmedEmail ||
      trimmedEmail === 'sin-correo@jrscargocr.com' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
    ) {
      setRegisterError(
        isEn ? 'Please enter a valid email address' : 'Por favor ingresa un correo electrónico válido'
      );
      return;
    }
    if (trimmedPhone.replace(/\D/g, '').length < 7) {
      setRegisterError(
        isEn
          ? 'Please enter your phone or WhatsApp number'
          : 'Por favor ingresa tu número de teléfono / WhatsApp (mínimo 8 dígitos)'
      );
      return;
    }

    try {
      setIsSubmittingLead(true);
      let activeSessionId = sessionId;
      if (!activeSessionId && typeof window !== 'undefined') {
        activeSessionId = `clari-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        localStorage.setItem('clari_session_id', activeSessionId);
        setSessionId(activeSessionId);
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('clari_lead_name', trimmedName);
        localStorage.setItem('clari_lead_email', trimmedEmail);
        localStorage.setItem('clari_lead_phone', trimmedPhone);
      }

      setUserName(trimmedName);
      setUserEmail(trimmedEmail);
      setUserPhone(trimmedPhone);
      setIsRegistered(true);

      // Save customer lead in `clients` table (session in /admin/chat-bot is created once they send a message)
      await fetch('/api/bot-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register_lead',
          sessionId: activeSessionId,
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
        }),
      });
    } catch (err) {
      console.error('Error saving lead:', err);
      setIsRegistered(true);
    } finally {
      setIsSubmittingLead(false);
    }
  };

  const sendMessageToAgent = async (textContent: string) => {
    const trimmed = textContent.trim();
    if (!trimmed || !isRegistered || !hasCompleteLeadData(userName, userEmail, userPhone)) return;

    setIsSendingToAgent(true);
    const optimisticMsg: SyncedChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      senderName: userName.trim(),
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setAgentMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await fetch('/api/bot-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'customer_message',
          sessionId,
          name: userName.trim(),
          email: userEmail.trim().toLowerCase(),
          phone: userPhone.trim(),
          content: trimmed,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.session?.messages) {
          setAgentMessages(data.session.messages);
        }
      }
    } catch (err) {
      console.error('Error sending message to agent:', err);
    } finally {
      setIsSendingToAgent(false);
    }
  };

  // Unified submit handler: strictly blocked unless registered with all 3 fields
  const handleUnifiedSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isRegistered || !hasCompleteLeadData(userName, userEmail, userPhone)) return;

    const trimmed = input.trim();
    if (!trimmed) return;

    if (chatMode === 'agent') {
      setInput('');
      await sendMessageToAgent(trimmed);
      return;
    }

    handleSubmit(e);
  };

  const handleQuickAction = async (queryText: string) => {
    if (!isRegistered || !hasCompleteLeadData(userName, userEmail, userPhone)) return;

    if (chatMode === 'agent') {
      await sendMessageToAgent(queryText);
      return;
    }

    await append({
      role: 'user',
      content: queryText,
    });
  };

  // Request live human agent in the web chat (alerts /admin/chat-bot and Gestión immediately)
  const handleRequestLiveAgent = async () => {
    if (!isRegistered || !hasCompleteLeadData(userName, userEmail, userPhone)) return;

    const nowIso = new Date().toISOString();
    setChatMode('agent');
    if (!takenByAgent) setTakenByAgent('Asesor en Línea');
    setIsSendingToAgent(true);

    const existingMsgs: SyncedChatMessage[] =
      agentMessages.length > 0
        ? agentMessages
        : messages.map((m, idx) => ({
            id: m.id || `m-${idx}`,
            role: m.role === 'user' ? 'user' : 'assistant',
            senderName: m.role === 'user' ? userName.trim() : 'Clari AI',
            content: m.content,
            createdAt: nowIso,
          }));

    const optimistic: SyncedChatMessage[] = [
      ...existingMsgs,
      {
        id: `usr-${Date.now()}`,
        role: 'user',
        senderName: userName.trim(),
        content: isEn ? '👨‍💻 I want to talk with an online advisor' : '👨‍💻 Solicito hablar con un asesor en línea',
        createdAt: nowIso,
      },
      {
        id: `sys-${Date.now() + 1}`,
        role: 'system',
        content: isEn
          ? '🔔 Request sent: Our advisors have been notified.'
          : '🔔 Solicitud enviada: Nuestros asesores han sido notificados en el panel de gestión.',
        createdAt: nowIso,
      },
      {
        id: `agt-${Date.now() + 2}`,
        role: 'agent',
        senderName: 'Asesor JRS Cargo',
        content: isEn
          ? 'Hello! 👋 We have notified our online advisors. Write your question or tracking number below and an agent will reply live right here.\n\n💬 If you prefer direct WhatsApp attention, tap here:\nhttps://wa.me/50672601238'
          : '¡Hola! 👋 Hemos recibido tu solicitud para hablar con un asesor en línea. Escribe tu consulta o número de guía aquí abajo y un agente te responderá en vivo por este chat.\n\n💬 Si deseas atención directa por WhatsApp, también puedes tocar aquí:\nhttps://wa.me/50672601238',
        createdAt: nowIso,
      },
    ];
    setAgentMessages(optimistic);

    try {
      const res = await fetch('/api/bot-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_agent',
          sessionId,
          name: userName.trim(),
          email: userEmail.trim().toLowerCase(),
          phone: userPhone.trim(),
          messages: existingMsgs,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.session?.messages) {
          setAgentMessages(data.session.messages);
        }
      }
    } catch (err) {
      console.error('Error requesting live agent:', err);
    } finally {
      setIsSendingToAgent(false);
    }
  };

  const handleReset = () => {
    setMessages([]);
    setAgentMessages([]);
    setChatMode('bot');
    setTakenByAgent('');
    setInput('');
    lastSyncedSignatureRef.current = '';
    if (typeof window !== 'undefined') {
      const newSid = `clari-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem('clari_session_id', newSid);
      setSessionId(newSid);
    }
  };

  const handleEditUserData = () => {
    setIsRegistered(false);
    setRegisterError('');
  };

  // Formatter for rich text rendering (No "Ver en Vivo", prominent WhatsApp Advisor button)
  const renderMessageContent = (content: string) => {
    const lines = content.split('\n');
    return (
      <div className="space-y-1.5 text-[13px] leading-relaxed">
        {lines.map((line, idx) => {
          if (!line.trim()) return <div key={idx} className="h-1" />;

          // Skip any legacy /tracking?number= links
          if (/jrscargocr\.com\/tracking\?number=/i.test(line) || /\/tracking\?number=/i.test(line)) {
            return null;
          }

          // Highlight locker creation link
          if (line.includes('jrscargocr.com/portal/registro') || line.includes('worldboxcr.com/jrscargo/register')) {
            return (
              <div key={idx} className="my-2">
                <a
                  href="/portal/registro"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-brand-yellow text-brand-blue font-bold rounded-xl text-xs hover:bg-brand-yellow/90 transition-transform active:scale-95 shadow-sm"
                >
                  <ExternalLink size={14} /> {t.footer.createLocker}
                </a>
              </div>
            );
          }

          // Render Prominent WhatsApp Advisor Button
          if (line.includes('wa.me/50672601238') || line.includes('+506 7260 1238')) {
            const urlMatch = line.match(/https?:\/\/wa\.me\/50672601238[^\s)"]*/i);
            const whatsappHref = urlMatch ? urlMatch[0] : 'https://wa.me/50672601238';
            return (
              <div key={idx} className="my-2.5">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#1fb855] text-white font-bold rounded-xl text-xs transition-all active:scale-95 shadow-md hover:shadow-lg"
                >
                  <MessageCircle size={16} />
                  <span>{isEn ? 'Talk to an Advisor on WhatsApp' : 'Hablar con un Asesor en WhatsApp'}</span>
                  <ExternalLink size={13} className="opacity-85" />
                </a>
              </div>
            );
          }

          // Escape HTML first to prevent XSS, then parse markdown-like bold *text* and auto-link standard URLs
          const escapedLine = line
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
          let formattedLine = escapedLine.replace(/\*(.*?)\*/g, '<strong>$1</strong>');
          formattedLine = formattedLine.replace(/(https?:\/\/[^\s&lt;&gt;&quot;']+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-brand-blue underline font-bold hover:text-brand-yellow transition-colors">$1</a>');

          return (
            <p 
              key={idx} 
              dangerouslySetInnerHTML={{ __html: formattedLine }} 
              className={line.startsWith('•') ? 'pl-2 text-gray-700 font-medium' : ''}
            />
          );
        })}
      </div>
    );
  };

  // Build displayedMessages: in 'agent' mode use agentMessages; in 'bot' mode use live AI messages merged with any agent/system messages
  const displayedMessages: SyncedChatMessage[] = (() => {
    if (chatMode === 'agent') {
      return agentMessages;
    }
    const aiMsgs: SyncedChatMessage[] = messages.map((m, idx) => ({
      id: m.id || `m-${idx}`,
      role: m.role === 'user' ? 'user' : 'assistant',
      senderName: m.role === 'user' ? userName : 'Clari AI',
      content: m.content,
      createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
    }));
    const extraAgentMsgs = agentMessages.filter(
      (am) => (am.role === 'agent' || am.role === 'system') && !aiMsgs.some((m) => m.id === am.id)
    );
    return [...aiMsgs, ...extraAgentMsgs];
  })();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[410px] h-[78vh] sm:h-[580px] max-h-[660px] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-gray-100"
          >
            {/* Header */}
            <div className="bg-[#0B1D2B] p-4 text-white flex justify-between items-center relative overflow-hidden shrink-0">
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-yellow/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center gap-3 relative z-10">
                <div className="relative">
                  <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 p-1 flex items-center justify-center">
                    <Image 
                      src={isPatriotic ? "/logo-patrio-clean.png" : "/logo.png"} 
                      alt="JRS Cargo" 
                      width={28} 
                      height={28} 
                      className="object-contain" 
                    />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-[#0B1D2B] rounded-full animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-black text-sm tracking-tight text-white flex items-center gap-1">
                      {chatMode === 'agent' ? (takenByAgent || 'Asesor JRS') : t.chat.title} {isPatriotic && '🇨🇷'}
                    </h3>
                    {chatMode === 'agent' ? (
                      <span className="text-[10px] px-1.5 py-0.5 bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 rounded font-bold uppercase tracking-wider flex items-center gap-1">
                        <Headset size={10} /> En Vivo
                      </span>
                    ) : (
                      <span className="text-[10px] px-1.5 py-0.2 bg-brand-yellow/20 text-brand-yellow rounded font-bold uppercase tracking-wider">AI</span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full"></span>{' '}
                    {chatMode === 'agent'
                      ? (isEn ? 'JRS Cargo Human Advisor' : 'Agente Oficial JRS Cargo en línea')
                      : `${t.chat.subtitle}${isPatriotic ? ' • ¡Mes Patrio!' : ''}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 relative z-10">
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-gray-400 hover:text-green-400 hover:bg-white/10 rounded-xl transition-colors"
                  title="WhatsApp"
                >
                  <MessageCircle size={18} />
                </a>
                {isRegistered && displayedMessages.length > 0 && (
                  <button
                    onClick={handleReset}
                    className="p-2 text-gray-400 hover:text-brand-yellow hover:bg-white/10 rounded-xl transition-colors"
                    title="Reiniciar chat"
                  >
                    <RotateCcw size={16} />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                  title="Cerrar chat"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Live Agent Banner when taken over from /admin */}
            {isRegistered && chatMode === 'agent' && (
              <div className="bg-emerald-600 text-white px-4 py-2 text-[11px] font-bold flex items-center justify-between shrink-0 shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>
                    👨‍💻 {isEn ? `Attended live by ${takenByAgent || 'JRS Advisor'}` : `Atendido en vivo por ${takenByAgent || 'Asesor JRS'}`}
                  </span>
                </div>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full">Tiempo real</span>
              </div>
            )}

            {/* Chat Conversation Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
              
              {/* Strict Lead Registration Gate: User MUST fill out Name, Email, and Phone before chatting */}
              {!isRegistered ? (
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm text-left animate-fade-in space-y-3">
                  <div className="flex items-center gap-2 text-brand-blue font-black text-sm">
                    <Sparkles size={16} className="text-brand-yellow" />
                    {isEn ? 'Welcome to JRS CARGO!' : '¡Bienvenido a JRS CARGO!'}
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {isEn 
                      ? "I'm Clari. To start your chat and provide personalized attention, please complete all your contact details:" 
                      : "Soy Clari. Para habilitar el chat y brindarte atención personalizada, por favor completa toda tu información de contacto:"}
                  </p>

                  <form onSubmit={handleRegisterSubmit} className="space-y-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">
                        {isEn ? 'Full Name *' : 'Nombre Completo *'}
                      </label>
                      <div className="relative">
                        <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder={isEn ? "E.g. John Doe" : "Ej. Carlos Mora"}
                          value={userName}
                          onChange={(e) => setUserName(e.target.value)}
                          className="w-full pl-8 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">
                        {isEn ? 'Email Address *' : 'Correo Electrónico *'}
                      </label>
                      <div className="relative">
                        <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="email"
                          required
                          placeholder={isEn ? "E.g. john@gmail.com" : "Ej. carlos@gmail.com"}
                          value={userEmail}
                          onChange={(e) => setUserEmail(e.target.value)}
                          className="w-full pl-8 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-gray-600 mb-1">
                        {isEn ? 'Phone / WhatsApp *' : 'Teléfono / WhatsApp *'}
                      </label>
                      <div className="relative">
                        <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="tel"
                          required
                          placeholder={isEn ? "E.g. +506 8888-8888" : "Ej. 8888-8888"}
                          value={userPhone}
                          onChange={(e) => setUserPhone(e.target.value)}
                          className="w-full pl-8 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-brand-blue focus:bg-white transition-all"
                        />
                      </div>
                    </div>

                    {registerError && (
                      <p className="text-[11px] text-red-600 font-semibold bg-red-50 px-3 py-2 rounded-xl border border-red-100">
                        {registerError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmittingLead}
                      className="w-full mt-1 py-2.5 bg-brand-blue hover:bg-brand-blue/95 active:scale-[0.98] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <span>{isSubmittingLead ? (isEn ? 'Validating...' : 'Validando datos...') : (isEn ? 'Start Chat' : 'Iniciar Atención')}</span>
                      <ArrowRight size={14} />
                    </button>
                  </form>
                </div>
              ) : (
                <>
                  {/* Welcome Presentation Card (When Registered & 0 messages) */}
                  {displayedMessages.length === 0 && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-left">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2 text-brand-blue font-bold text-xs">
                            <Sparkles size={14} className="text-brand-yellow" />
                            {isEn ? `Hello, ${userName.split(' ')[0]}!` : `¡Hola, ${userName.split(' ')[0]}!`}
                          </div>
                          <button
                            type="button"
                            onClick={handleEditUserData}
                            className="text-[10px] font-semibold text-gray-400 hover:text-brand-blue underline"
                          >
                            {isEn ? 'Edit info' : 'Editar mis datos'}
                          </button>
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed mb-3">
                          {t.chat.greetingDesc}
                        </p>
                        <div className="pt-2 border-t border-gray-50 flex items-center justify-between text-[11px] text-gray-400">
                          <span>{isEn ? '⚡ Instant response' : '⚡ Respuesta inmediata'}</span>
                          <span className="font-bold text-brand-blue">Miami • España • China</span>
                        </div>
                      </div>

                      {/* Quick Action Buttons */}
                      <div>
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-1 mb-2">{t.chat.faqTitle}</p>
                        <div className="grid grid-cols-1 gap-2">
                          {quickActions.map(action => {
                            const Icon = action.icon;
                            return (
                              <button
                                key={action.id}
                                onClick={() => handleQuickAction(action.query)}
                                className="w-full text-left p-3 rounded-2xl bg-white hover:bg-brand-blue/5 border border-gray-100 hover:border-brand-blue/20 flex items-center justify-between transition-all group shadow-sm hover:shadow cursor-pointer"
                              >
                                <div className="flex items-center gap-2.5">
                                  <div className="w-7 h-7 rounded-xl bg-brand-blue/5 text-brand-blue group-hover:bg-brand-blue group-hover:text-white flex items-center justify-center transition-colors">
                                    <Icon size={14} />
                                  </div>
                                  <span className="text-xs font-bold text-gray-700 group-hover:text-brand-blue transition-colors">
                                    {action.label}
                                  </span>
                                </div>
                                <ChevronRight size={14} className="text-gray-400 group-hover:text-brand-blue group-hover:translate-x-0.5 transition-all" />
                              </button>
                            );
                          })}

                          {/* Prominent "Hablar con un Asesor en Línea" Button */}
                          <button
                            type="button"
                            onClick={handleRequestLiveAgent}
                            className="w-full text-left p-3 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/70 hover:from-emerald-100 hover:to-teal-100 border border-emerald-200/90 flex items-center justify-between transition-all group shadow-sm hover:shadow cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-2xs relative">
                                <Headset size={14} />
                                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
                              </div>
                              <div>
                                <span className="block text-xs font-black text-emerald-900">
                                  {isEn ? 'Talk to an Online Advisor' : 'Hablar con un Asesor en Línea'}
                                </span>
                                <span className="block text-[10px] font-semibold text-emerald-700/80">
                                  {isEn ? 'Live attention right here in this chat' : 'Atención en vivo por un agente en este chat'}
                                </span>
                              </div>
                            </div>
                            <ChevronRight size={14} className="text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Message List */}
                  {displayedMessages.map((m) => {
                    if (m.role === 'system') {
                      return (
                        <div key={m.id} className="flex justify-center my-2 animate-fade-in">
                          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-full text-[11px] font-bold text-center shadow-2xs">
                            {m.content.replace(/\*/g, '')}
                          </div>
                        </div>
                      );
                    }

                    const isUser = m.role === 'user';
                    const isAgent = m.role === 'agent';

                    return (
                      <div key={m.id} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                        {!isUser && (
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 shadow-sm mt-0.5 ${
                              isAgent ? 'bg-emerald-600 text-white' : 'bg-[#0B1D2B] text-brand-yellow'
                            }`}
                          >
                            {isAgent ? <Headset size={14} /> : <Bot size={14} />}
                          </div>
                        )}

                        <div
                          className={`max-w-[85%] p-3.5 rounded-2xl shadow-sm text-left ${
                            isUser
                              ? 'bg-brand-blue text-white rounded-tr-sm font-medium text-xs'
                              : isAgent
                                ? 'bg-emerald-50/80 border border-emerald-200 text-gray-800 rounded-tl-sm'
                                : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                          }`}
                        >
                          {isAgent && (
                            <div className="flex items-center gap-1.5 mb-1 text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">
                              <span>👨‍💻 {m.senderName || takenByAgent || 'Asesor JRS Cargo'}</span>
                            </div>
                          )}
                          {isUser ? (
                            <p className="whitespace-pre-wrap">{m.content}</p>
                          ) : (
                            renderMessageContent(m.content)
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Typing Loader */}
                  {(isLoading || isSendingToAgent) && (
                    <div className="flex gap-2.5 justify-start animate-fade-in">
                      <div className="w-7 h-7 rounded-xl bg-[#0B1D2B] text-brand-yellow flex items-center justify-center shrink-0">
                        <Bot size={14} />
                      </div>
                      <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm p-3.5 shadow-sm flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-brand-blue rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-2 h-2 bg-brand-blue rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-2 h-2 bg-brand-blue rounded-full animate-bounce" />
                      </div>
                    </div>
                  )}

                  {error && chatMode !== 'agent' && (
                    <div className="p-3 bg-red-50 text-red-700 rounded-2xl text-xs text-center border border-red-100">
                      <p className="font-bold mb-1">{isEn ? 'We are experiencing high demand.' : 'Estamos experimentando una alta demanda.'}</p>
                      <p>{isEn ? 'Please contact us directly on our ' : 'Por favor contáctanos directamente a nuestro '}<a href="https://wa.me/50672601238" target="_blank" rel="noopener noreferrer" className="font-bold underline text-green-700">{isEn ? 'Official WhatsApp (+506 7260 1238)' : 'WhatsApp Oficial (+506 7260 1238)'}</a>.</p>
                    </div>
                  )}
                </>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Pills Bar (Only when Registered and conversation is active) */}
            {isRegistered && displayedMessages.length > 0 && (
              <div className="px-3 py-1.5 bg-white border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto scrollbar-hide shrink-0">
                {chatMode !== 'agent' && (
                  <button
                    type="button"
                    onClick={handleRequestLiveAgent}
                    className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold whitespace-nowrap transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                  >
                    <Headset size={12} />
                    <span>{isEn ? 'Online Advisor' : 'Asesor en Línea'}</span>
                  </button>
                )}
                <button
                  onClick={() => handleQuickAction(t.chat.faqRatesQuery)}
                  className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-brand-blue/10 text-gray-700 hover:text-brand-blue text-[11px] font-semibold whitespace-nowrap transition-colors"
                >
                  {t.chat.pillRates}
                </button>
                <button
                  onClick={() => handleQuickAction(t.chat.faqLockerQuery)}
                  className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-brand-blue/10 text-gray-700 hover:text-brand-blue text-[11px] font-semibold whitespace-nowrap transition-colors"
                >
                  {t.chat.pillLocker}
                </button>
                <button
                  onClick={() => handleQuickAction(t.chat.faqTimesQuery)}
                  className="px-2.5 py-1 rounded-full bg-gray-100 hover:bg-brand-blue/10 text-gray-700 hover:text-brand-blue text-[11px] font-semibold whitespace-nowrap transition-colors"
                >
                  {t.chat.pillTimes}
                </button>
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-full bg-green-50 hover:bg-green-100 text-green-700 text-[11px] font-semibold whitespace-nowrap transition-colors flex items-center gap-1"
                >
                  <MessageCircle size={12} /> {t.chat.pillWhatsApp}
                </a>
              </div>
            )}

            {/* Input Bar: Strictly locked until customer registers all 3 fields */}
            {isRegistered ? (
              <div className="p-3.5 bg-white border-t border-gray-100 shrink-0">
                <form onSubmit={handleUnifiedSubmit} className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={handleInputChange}
                    placeholder={
                      chatMode === 'agent'
                        ? (isEn ? `Write a message to ${takenByAgent || 'advisor'}...` : `Escribe tu mensaje a ${takenByAgent || 'nuestro asesor'}...`)
                        : t.chat.inputPlaceholder
                    }
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-brand-blue focus:ring-1 focus:ring-brand-blue transition-all"
                    disabled={isLoading || isSendingToAgent}
                  />
                  <button
                    type="submit"
                    disabled={isLoading || isSendingToAgent || !input.trim()}
                    className={`w-10 h-10 rounded-2xl disabled:opacity-40 text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0 ${
                      chatMode === 'agent' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-brand-blue hover:bg-brand-blue/90'
                    }`}
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            ) : (
              <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-[11px] font-semibold text-gray-500 flex items-center justify-center gap-1.5 shrink-0">
                <Lock size={13} className="text-brand-blue shrink-0" />
                <span>
                  {isEn
                    ? 'Complete your name, email, and phone above to start chatting'
                    : 'Completa tu nombre, correo y teléfono arriba para escribir'}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          onMouseEnter={() => setIsTriggerHovered(true)}
          onMouseLeave={() => setIsTriggerHovered(false)}
          className="group flex items-center gap-3 transition-transform focus:outline-none"
          aria-label="Abrir asistente Clari"
        >
          <motion.div
            animate={isTriggerHovered ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: 8, scale: 0.92 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="bg-[#0B1D2B] text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-white/10 text-xs font-bold whitespace-nowrap hidden sm:flex items-center gap-2 pointer-events-none"
          >
            <Sparkles size={14} className="text-brand-yellow animate-spin" />
            <span>
              👋 {isEn ? 'Hi! Talk with' : '¡Hola! Habla con'}{' '}
              <strong className="text-brand-yellow font-black">Clari</strong>
            </span>
          </motion.div>

          <motion.div
            whileTap={{ scale: 0.92 }}
            className="relative cursor-pointer"
          >
            <AnimatedRobotFace
              isHovered={isTriggerHovered}
              isPatriotic={isPatriotic}
            />
          </motion.div>
        </button>
      )}
    </div>
  );
}
