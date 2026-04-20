import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiSend, FiVolume2, FiLoader, FiUser, FiCpu } from 'react-icons/fi';
import { FaRobot } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { ThreeDots } from 'react-loader-spinner';

const VoiceAgent = () => {
  const [question, setQuestion] = useState('');
  const [voiceType, setVoiceType] = useState('male');
  const [language, setLanguage] = useState('hindi');
  const [aiModel, setAiModel] = useState('openai');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Load welcome message
    if (messages.length === 0) {
      setMessages([
        {
          type: 'ai',
          text: language === 'hindi' 
            ? 'नमस्ते! मैं आपका AI वॉयस असिस्टेंट हूं। मुझसे कुछ भी पूछिए!'
            : 'Hello! I am your AI Voice Assistant. Ask me anything!',
          timestamp: new Date()
        }
      ]);
    }
  }, [language]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!question.trim()) {
      toast.error('Please enter a question');
      return;
    }

    if (question.length > 500) {
      toast.error('Question is too long. Maximum 500 characters.');
      return;
    }

    const userMessage = {
      type: 'user',
      text: question,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setLoading(true);

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_URL}/agent/ask`, {
        question: question.trim(),
        voiceType,
        language,
        aiModel
      });

      if (response.data.success) {
        const aiMessage = {
          type: 'ai',
          text: response.data.data.answer,
          audio: response.data.data.audio,
          audioContentType: response.data.data.audioContentType,
          timestamp: new Date(response.data.data.timestamp)
        };

        setMessages(prev => [...prev, aiMessage]);
        
        // Play audio
        if (response.data.data.audio) {
          playAudio(response.data.data.audio, response.data.data.audioContentType);
        }
        
        toast.success('Response received!');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.response?.data?.message || 'Failed to get response');
      
      // Add error message
      setMessages(prev => [...prev, {
        type: 'error',
        text: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
      setQuestion('');
    }
  };

  const playAudio = (base64Audio, contentType = 'audio/mpeg') => {
    try {
      // Stop any currently playing audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      // Convert base64 to blob
      const byteCharacters = atob(base64Audio);
      const byteNumbers = new Array(byteCharacters.length);
      
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: contentType });
      const audioUrl = URL.createObjectURL(blob);

      // Create and play audio
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      audio.onplay = () => setIsPlaying(true);
      audio.onended = () => {
        setIsPlaying(false);
        URL.revokeObjectURL(audioUrl);
      };
      audio.onerror = () => {
        setIsPlaying(false);
        toast.error('Failed to play audio');
        URL.revokeObjectURL(audioUrl);
      };

      audio.play().catch(error => {
        console.error('Audio playback error:', error);
        toast.error('Failed to play audio. Please check your browser settings.');
        setIsPlaying(false);
      });

    } catch (error) {
      console.error('Audio processing error:', error);
      toast.error('Failed to process audio');
      setIsPlaying(false);
    }
  };

  const formatTime = (date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="glass-morphism rounded-2xl p-6">
      {/* Configuration Panel */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-white/40 rounded-xl"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Voice Type
          </label>
          <select
            value={voiceType}
            onChange={(e) => setVoiceType(e.target.value)}
            className="select-field w-full"
          >
            <option value="male">Male Voice</option>
            <option value="female">Female Voice</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="select-field w-full"
          >
            <option value="hindi">Hindi (हिंदी)</option>
            <option value="english">English</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            AI Model
          </label>
          <select
            value={aiModel}
            onChange={(e) => setAiModel(e.target.value)}
            className="select-field w-full"
          >
            <option value="openai">OpenAI GPT</option>
            <option value="gemini">Google Gemini</option>
          </select>
        </div>
      </motion.div>

      {/* Chat Messages */}
      <div className="h-[400px] overflow-y-auto mb-4 space-y-4 p-4 bg-white/20 rounded-xl">
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`${
                  message.type === 'user' 
                    ? 'chat-bubble-user' 
                    : message.type === 'error'
                    ? 'bg-red-100 text-red-700 rounded-2xl p-4 max-w-[80%]'
                    : 'chat-bubble-ai'
                }`}
              >
                <div className="flex items-center space-x-2 mb-1">
                  {message.type === 'user' ? (
                    <FiUser className="text-white" />
                  ) : message.type === 'error' ? (
                    <FiCpu className="text-red-700" />
                  ) : (
                    <FaRobot className="text-primary-600" />
                  )}
                  <span className={`text-xs ${
                    message.type === 'user' ? 'text-white/80' : 'text-gray-500'
                  }`}>
                    {formatTime(message.timestamp)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{message.text}</p>
                
                {message.audio && (
                  <button
                    onClick={() => playAudio(message.audio, message.audioContentType)}
                    className="mt-2 flex items-center space-x-2 text-sm text-primary-600 hover:text-primary-700 transition-colors"
                  >
                    <FiVolume2 className={isPlaying ? 'animate-pulse' : ''} />
                    <span>{isPlaying ? 'Playing...' : 'Play again'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex space-x-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={language === 'hindi' ? 'अपना प्रश्न लिखें...' : 'Type your question...'}
          className="input-field flex-1"
          disabled={loading}
          maxLength={500}
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="btn-primary flex items-center space-x-2"
        >
          {loading ? (
            <>
              <ThreeDots
                height="20"
                width="20"
                color="#ffffff"
                ariaLabel="loading"
              />
              <span>Processing...</span>
            </>
          ) : (
            <>
              <FiSend />
              <span>Send</span>
            </>
          )}
        </button>
      </form>

      {/* Character count */}
      <div className="text-xs text-gray-500 mt-2 text-right">
        {question.length}/500 characters
      </div>
    </div>
  );
};

export default VoiceAgent;