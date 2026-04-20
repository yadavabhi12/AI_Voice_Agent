import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, Send, Loader, Moon, Sun, Bot, User, CircleDot } from 'lucide-react';

const AI_Voice = () => {
    const [you_voice, setyour_voice] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [darkMode, setDarkMode] = useState(true);
    const [recognition, setRecognition] = useState(null);
    const [error, setError] = useState("");
    const [conversation, setConversation] = useState([]);
    const [isMuted, setIsMuted] = useState(false);
    
    const messagesEndRef = useRef(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const instance = new SpeechRecognition();
            instance.continuous = false;
            instance.interimResults = false; // Set to false for cleaner voice-to-text
            instance.lang = "en-US";
            setRecognition(instance);
        } else {
            setError("Browser doesn't support Speech Recognition.");
        }
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [conversation]);

    const speak = (text) => {
        if (isMuted) return;
        window.speechSynthesis.cancel(); // Stop any previous speech
        const speech = new SpeechSynthesisUtterance(text);
        speech.onstart = () => setIsSpeaking(true);
        speech.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(speech);
    };

    const fetchData = async (textToSend) => {
        const message = textToSend || you_voice;
        if (!message) return;

        setIsLoading(true);
        try {
            const response = await fetch("http://localhost:5000/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message })
            });
            const data = await response.json();
            
            setConversation(prev => [...prev, { type: 'ai', message: data.reply, timestamp: new Date().toLocaleTimeString() }]);
            speak(data.reply);
            setyour_voice(""); // Clear input
        } catch (err) {
            setError("Server connection failed.");
        } finally {
            setIsLoading(false);
        }
    };

    const startListening = () => {
        if (!recognition) return;
        setError("");
        setIsListening(true);
        recognition.start();

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setyour_voice(transcript);
            setConversation(prev => [...prev, { type: 'user', message: transcript, timestamp: new Date().toLocaleTimeString() }]);
            fetchData(transcript); // Pass directly to avoid state delay
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
    };

    return (
        <div className={`min-h-screen p-4 flex flex-col transition-all ${darkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
            {/* Top Bar */}
            <div className="flex justify-between items-center max-w-2xl mx-auto w-full mb-8">
                <div className="flex items-center gap-2">
                    <Bot className={isSpeaking ? "text-blue-500 animate-bounce" : "text-blue-400"} />
                    <h1 className="font-bold text-xl">Gemini Voice Assistant</h1>
                </div>
                <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-full bg-gray-800">
                    {darkMode ? <Sun size={20} /> : <Moon size={20} className="text-white" />}
                </button>
            </div>

            {/* Chat Area */}
            <div className="flex-1 max-w-2xl mx-auto w-full overflow-y-auto space-y-4 mb-24 custom-scrollbar">
                {conversation.map((msg, i) => (
                    <div key={i} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`p-4 rounded-2xl max-w-[85%] ${msg.type === 'user' ? 'bg-blue-600' : 'bg-gray-800 border border-gray-700'}`}>
                            <p className="text-sm opacity-50 mb-1">{msg.type === 'user' ? 'You' : 'AI'}</p>
                            <p>{msg.message}</p>
                        </div>
                    </div>
                ))}
                {isLoading && <Loader className="animate-spin mx-auto text-blue-500" />}
                <div ref={messagesEndRef} />
            </div>

            {/* Floating Controls */}
            <div className="fixed bottom-8 left-0 right-0 px-4">
                <div className="max-w-2xl mx-auto bg-gray-800/80 backdrop-blur-md p-4 rounded-3xl border border-gray-700 shadow-2xl flex items-center gap-4">
                    <button 
                        onClick={isListening ? () => recognition.stop() : startListening}
                        className={`p-4 rounded-full transition-all ${isListening ? 'bg-red-500 animate-pulse' : 'bg-blue-600 hover:scale-105'}`}
                    >
                        {isListening ? <MicOff /> : <Mic />}
                    </button>
                    <input 
                        className="bg-transparent flex-1 outline-none text-white"
                        placeholder="Ask me anything..."
                        value={you_voice}
                        onChange={(e) => setyour_voice(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && fetchData()}
                    />
                    <button onClick={() => fetchData()} disabled={!you_voice} className="p-2 text-blue-400 disabled:opacity-30">
                        <Send />
                    </button>
                </div>
                {error && <p className="text-center text-red-400 text-xs mt-2">{error}</p>}
            </div>
        </div>
    );
};

export default AI_Voice;