import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Play, StopCircle, Trash2, Send } from "lucide-react";

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

const App = () => {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [manualInput, setManualInput] = useState("");

  const recognitionRef = useRef(null);
  const shouldRestartRef = useRef(false);
  const chatEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  // Fetch AI response from backend
  const fetchAIResponse = async (userText) => {
    try {
      console.log("Processing text:", userText);

      const response = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: userText }),
      });

      const data = await response.json();
      console.log("Received response:", data);
      
      return data.reply;
    } catch (error) {
      console.error("Error fetching from backend:", error);
      // Fallback to local responses if backend is not available
      return getLocalResponse(userText);
    }
  };

  // Local fallback responses
  const getLocalResponse = (userText) => {
    const text = userText.toLowerCase();
    
    if (text.includes("hello") || text.includes("hi") || text.includes("hey")) {
      return "Hello! How can I help you today?";
    } else if (text.includes("tired")) {
      return "Sounds like you need a break. Take it easy and rest well!";
    } else if (text.includes("how are you")) {
      return "I'm doing great! Thanks for asking. How can I assist you today?";
    } else if (text.includes("bye") || text.includes("goodbye")) {
      return "Goodbye! Have a great day! It was nice talking to you!";
    } else if (text.includes("your name")) {
      return "I'm your AI Voice Assistant! You can call me Assistant.";
    } else if (text.includes("help")) {
      return "I can help you with general conversations, answer questions, or just chat with you. What would you like to know?";
    } else if (text.includes("thank")) {
      return "You're very welcome! I'm happy to help!";
    } else {
      return "That's interesting. Tell me more about that. I'm here to listen and help!";
    }
  };

  // Handle reply and add to chat history
  const handleReply = async (userText) => {
    if (!userText.trim()) return;

    // Add user message to chat history
    const userMessage = { type: "user", text: userText, timestamp: new Date() };
    setChatHistory(prev => [...prev, userMessage]);
    
    setIsTyping(true);
    
    // Get AI response
    let responseText;
    try {
      responseText = await fetchAIResponse(userText);
    } catch (error) {
      responseText = getLocalResponse(userText);
    }
    
    setReply(responseText);
    
    // Add AI response to chat history
    const aiMessage = { type: "ai", text: responseText, timestamp: new Date() };
    setChatHistory(prev => [...prev, aiMessage]);
    
    setIsTyping(false);
    
    // Speak the response
    await speak(responseText);
    setIsProcessing(false);
  };

  const speak = (message) => {
    return new Promise((resolve) => {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();
      
      const speech = new SpeechSynthesisUtterance(message);
      speech.lang = "en-US";
      speech.rate = 1;
      speech.pitch = 1;
      speech.volume = 1;
      speech.onend = () => {
        resolve();
      };
      speech.onerror = (error) => {
        console.error("Speech error:", error);
        resolve();
      };
      window.speechSynthesis.speak(speech);
    });
  };

  // Initialize speech recognition
  useEffect(() => {
    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in your browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log("Recognition started");
      setText("");
    };

    recognition.onresult = (event) => {
      let transcript = "";
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      
      setText(transcript);
      
      // Check if this is a final result
      if (event.results[event.results.length - 1].isFinal) {
        if (transcript.trim()) {
          setIsProcessing(true);
          handleReply(transcript);
        }
      }
    };

    recognition.onerror = (event) => {
      console.error("Recognition error:", event.error);
      
      if (event.error === "no-speech") {
        // Continue listening if no speech detected
        if (shouldRestartRef.current && listening) {
          setTimeout(() => {
            try {
              recognition.start();
            } catch (e) {
              console.log("Restart error:", e);
            }
          }, 100);
        }
      } else if (event.error === "audio-capture") {
        alert("No microphone found. Please check your microphone connection.");
        stopListening();
      } else if (event.error === "not-allowed") {
        alert("Microphone access denied. Please allow microphone access and try again.");
        stopListening();
      }
    };

    recognition.onend = () => {
      console.log("Recognition ended");
      if (shouldRestartRef.current && listening && !isProcessing) {
        setTimeout(() => {
          try {
            recognition.start();
            console.log("Recognition restarted");
          } catch (e) {
            console.log("Failed to restart:", e);
          }
        }, 200);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.log("Cleanup error:", e);
        }
      }
      window.speechSynthesis.cancel();
    };
  }, [listening, isProcessing]);

  const startListening = async () => {
    try {
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop()); // Stop the stream immediately after getting permission
      setPermissionGranted(true);
      
      // Set flags before starting
      shouldRestartRef.current = true;
      setListening(true);
      setText("");
      
      // Small delay to ensure state is updated
      setTimeout(() => {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.start();
            console.log("Started listening");
          } catch (e) {
            console.log("Start error:", e);
            if (e.name === "InvalidStateError") {
              recognitionRef.current.stop();
              setTimeout(() => {
                recognitionRef.current.start();
              }, 100);
            }
          }
        }
      }, 100);
    } catch (error) {
      console.error("Mic permission error:", error);
      alert("Microphone access is required for voice input. Please allow microphone access and try again.");
    }
  };

  const stopListening = () => {
    shouldRestartRef.current = false;
    setListening(false);
    setIsProcessing(false);
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.log("Stop error:", e);
      }
    }
    
    window.speechSynthesis.cancel();
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    
    const userText = manualInput;
    setManualInput("");
    setIsProcessing(true);
    await handleReply(userText);
    setIsProcessing(false);
  };

  const clearChat = () => {
    setChatHistory([]);
    setText("");
    setReply("");
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold mb-1">AI Voice Assistant</h2>
              <p className="text-blue-100 text-sm">
                {listening ? (
                  isProcessing ? "🤔 Processing your request..." : "🎤 Listening... Speak now!"
                ) : (
                  "🔴 Click the microphone to start"
                )}
              </p>
            </div>
            <button
              onClick={clearChat}
              className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors"
              title="Clear chat"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {chatHistory.length === 0 ? (
            <div className="text-center text-gray-400 mt-20">
              <Mic className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Start a conversation!</p>
              <p className="text-sm">Click the microphone button and start speaking</p>
              <p className="text-xs mt-4">Or type your message below</p>
            </div>
          ) : (
            chatHistory.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[70%] rounded-lg p-3 ${
                    message.type === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  <p className="text-sm">{message.text}</p>
                  <p className={`text-xs mt-1 ${message.type === "user" ? "text-blue-200" : "text-gray-400"}`}>
                    {formatTime(message.timestamp)}
                  </p>
                </div>
              </div>
            ))
          )}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-gray-100 rounded-lg p-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Voice Controls */}
        <div className="border-t border-gray-200 p-6">
          <div className="flex justify-center mb-4">
            <button
              onClick={listening ? stopListening : startListening}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
                listening
                  ? "bg-red-500 hover:bg-red-600 shadow-lg shadow-red-300 animate-pulse"
                  : "bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-300"
              }`}
              disabled={isProcessing}
            >
              {listening ? (
                <MicOff className="text-white w-8 h-8" />
              ) : (
                <Mic className="text-white w-8 h-8" />
              )}
            </button>
          </div>

          {/* Current Speech Text */}
          {text && listening && !isProcessing && (
            <div className="mb-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-700 font-medium">Currently hearing:</p>
              <p className="text-gray-700">{text}</p>
            </div>
          )}

          {/* Manual Input */}
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Or type your message here..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={listening || isProcessing}
            />
            <button
              type="submit"
              disabled={!manualInput.trim() || listening || isProcessing}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>

          {listening && (
            <div className="mt-4 text-center">
              <p className="text-sm text-green-600">
                🎤 Microphone is active! Speak clearly and naturally.
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Say "bye" or "goodbye" to end the conversation, or click the red button to stop
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;