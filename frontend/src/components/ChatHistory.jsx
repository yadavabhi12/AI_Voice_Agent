import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiTrash2, FiClock, FiUser, FiCpu } from 'react-icons/fi';
import { FaRobot } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { ThreeDots } from 'react-loader-spinner';

const ChatHistory = () => {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0
  });

  useEffect(() => {
    fetchChatHistory();
  }, [page]);

  const fetchChatHistory = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/agent/history`, {
        params: { page, limit: 20 }
      });

      if (response.data.success) {
        setChats(response.data.data.chats);
        setPagination(response.data.data.pagination);
      }
    } catch (error) {
      console.error('Error fetching chat history:', error);
      toast.error('Failed to load chat history');
    } finally {
      setLoading(false);
    }
  };

  const deleteChat = async (chatId) => {
    if (!confirm('Are you sure you want to delete this chat?')) return;

    try {
      const response = await axios.delete(`${import.meta.env.VITE_API_URL}/agent/${chatId}`);

      if (response.data.success) {
        setChats(chats.filter(chat => chat._id !== chatId));
        toast.success('Chat deleted successfully');
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
      toast.error('Failed to delete chat');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  };

  const getLanguageLabel = (language) => {
    return language === 'hindi' ? 'हिंदी' : 'English';
  };

  if (loading && page === 1) {
    return (
      <div className="flex justify-center items-center h-64">
        <ThreeDots
          height="80"
          width="80"
          color="#3b82f6"
          ariaLabel="loading"
        />
      </div>
    );
  }

  return (
    <div className="glass-morphism rounded-2xl p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Chat History</h2>

      {chats.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No chats yet</h3>
          <p className="text-gray-500">Start a conversation with the AI Voice Agent</p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            <AnimatePresence>
              {chats.map((chat, index) => (
                <motion.div
                  key={chat._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white/50 rounded-xl p-4 hover:shadow-md transition-all duration-200"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary-100 p-2 rounded-lg">
                        <FiUser className="text-primary-600" />
                      </div>
                      <p className="font-medium text-gray-800">{chat.question}</p>
                    </div>
                    <button
                      onClick={() => deleteChat(chat._id)}
                      className="text-gray-400 hover:text-red-500 transition-colors p-1"
                      title="Delete chat"
                    >
                      <FiTrash2 />
                    </button>
                  </div>

                  <div className="ml-12">
                    <div className="flex items-start space-x-3">
                      <div className="bg-gray-100 p-2 rounded-lg">
                        <FaRobot className="text-gray-600" />
                      </div>
                      <p className="text-gray-600">{chat.aiResponse}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 ml-12 text-sm text-gray-500">
                    <div className="flex items-center space-x-4">
                      <span className="flex items-center space-x-1">
                        <FiClock className="text-xs" />
                        <span>{formatDate(chat.createdAt)}</span>
                      </span>
                      <span className="px-2 py-1 bg-gray-100 rounded-full text-xs">
                        {chat.voiceType === 'male' ? '👨 Male' : '👩 Female'}
                      </span>
                      <span className="px-2 py-1 bg-gray-100 rounded-full text-xs">
                        {getLanguageLabel(chat.language)}
                      </span>
                      <span className="px-2 py-1 bg-gray-100 rounded-full text-xs">
                        <FiCpu className="inline mr-1" />
                        {chat.aiModel === 'openai' ? 'OpenAI' : 'Gemini'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center items-center space-x-4 mt-6">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-white/80 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white transition-colors"
              >
                Previous
              </button>
              <span className="text-gray-600">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
                className="px-4 py-2 bg-white/80 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ChatHistory;