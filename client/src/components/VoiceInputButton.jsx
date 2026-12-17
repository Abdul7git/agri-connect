import React, { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Telugu (te-IN) & English (en-IN) Voice-Assisted Input using Browser Web Speech API
 */
export default function VoiceInputButton({ onTranscript, placeholderHint }) {
  const { lang, t, pick } = useLanguage();
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setUnsupported(true);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript || '';
      if (text && onTranscript) onTranscript(text);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <button
        type="button"
        onClick={startVoice}
        className={`btn ${listening ? 'btn-danger' : 'btn-secondary'}`}
        style={{ minHeight: 46 }}
      >
        {listening ? <MicOff size={18} /> : <Mic size={18} />}
        <span>{listening ? t('common.listening') : t('common.voiceHelp')}</span>
      </button>
      {unsupported && (
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {placeholderHint || pick('Voice input not supported in this browser.', 'ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు — కీబోర్డ్ వాడండి.', 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है — कीबोर्ड का उपयोग करें।')}
        </span>
      )}
    </div>
  );
}
