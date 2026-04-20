import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Play, StopCircle } from "lucide-react";

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

const App = () => {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [permissionGranted, setPermissionGranted] = useState(false);

  const recognitionRef = useRef(null);

  useEffect(() => { 
    if (!SpeechRecognition) {
      alert("Speech Recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let transcript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      setText(transcript);

      if (event.results[event.results.length - 1].isFinal) {
        handleReply(transcript);
      }
    };

    recognition.onend = () => {
      if (listening) {
        recognition.start();
      }
    };

    recognitionRef.current = recognition;
  }, [listening]);

  const handleReply = (userText) => {
    let response = "";

    if (userText.toLowerCase().includes("hello")) {
      response = "Hello! How can I help you today?";
    } else if (userText.toLowerCase().includes("tired")) {
      response = "Sounds like you need a break. Take it easy.";
    } else {
      response = "I understand. Tell me more.";
    }

    setReply(response);
    speak(response);
  };

  const speak = (message) => {
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-US";
    speech.rate = 1;
    speech.pitch = 1;
    window.speechSynthesis.speak(speech);
  };

  const startListening = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionGranted(true);

      recognitionRef.current.start();
      setListening(true);
    } catch (error) {
      alert("Mic permission denied");
    }
  };

  const stopListening = () => {
    recognitionRef.current.stop();
    setListening(false);
    window.speechSynthesis.cancel();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800 mb-2">AI Voice Assistant bnkjlnkljnk</h2>
          <p className="text-gray-600">
            {listening ? "Listening..." : "Click to start conversation"}
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <div
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
              listening
                ? "bg-green-500 shadow-lg shadow-green-300 animate-pulse"
                : "bg-gray-300"
            }`}
          >
            {listening ? (
              <Mic className="text-white w-12 h-12" />
            ) : (
              <MicOff className="text-white w-12 h-12" />
            )}
          </div>
        </div>

        <div className="flex justify-center space-x-4 mb-8">
          {!listening ? (
            <button
              onClick={startListening}
              className="bg-blue-600 text-white px-8 py-3 rounded-xl shadow-lg hover:bg-blue-700 hover:scale-105 transition-all duration-200 flex items-center gap-2 font-medium"
            >
              <Play className="w-5 h-5" />
              Start Talking
            </button>
          ) : (
            <button
              onClick={stopListening}
              className="bg-red-500 text-white px-8 py-3 rounded-xl shadow-lg hover:bg-red-600 hover:scale-105 transition-all duration-200 flex items-center gap-2 font-medium"
            >
              <StopCircle className="w-5 h-5" />
              Stop
            </button>
          )}
        </div>

        <div className="space-y-4">
        
          <div className="bg-gray-100 p-5 rounded-xl border-l-4 border-gray-400">
            <p className="text-sm text-gray-500 font-medium mb-1">You</p>
            <p className="text-gray-800">{text || "Say something..."}</p>
          </div>

          <div className="bg-blue-50 p-5 rounded-xl border-l-4 border-blue-500">
            <p className="text-sm text-blue-600 font-medium mb-1">AI</p>
            <p className="text-gray-800">{reply || "Waiting for input..."}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
