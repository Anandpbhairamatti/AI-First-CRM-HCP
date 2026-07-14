import React, { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { type RootState, type AppDispatch, addChatMessage, setLoading, updateInteraction } from './store';
import axios from 'axios';
import { Send, User, Bot, Loader2, FileText, Calendar, Clock, Smile, Stethoscope } from 'lucide-react';

const API_URL = 'http://localhost:8000';

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const { interaction, chatHistory, isLoading } = useSelector((state: RootState) => state.app);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    dispatch(addChatMessage({ id: Date.now().toString(), text: userMessage, sender: 'user' }));
    dispatch(setLoading(true));

    try {
      const response = await axios.post(`${API_URL}/chat`, {
        message: userMessage,
        history: chatHistory.map(m => ({ role: m.sender, content: m.text })),
        interaction_id: interaction.id
      });

      dispatch(addChatMessage({ id: (Date.now() + 1).toString(), text: response.data.response, sender: 'ai' }));
      
      // Fetch latest interaction state if an ID exists, or try to fetch the most recently created
      // In a more robust system, the backend would return the interaction state directly in the chat response
      // For this demo, we'll fetch all interactions and assume the last one is ours if we don't have an ID
      const interactionsRes = await axios.get(`${API_URL}/interactions`);
      if (interactionsRes.data && interactionsRes.data.length > 0) {
        const latest = interactionsRes.data[interactionsRes.data.length - 1];
        dispatch(updateInteraction(latest));
      }

    } catch (error) {
      console.error("Error communicating with AI", error);
      dispatch(addChatMessage({ id: (Date.now() + 1).toString(), text: "Sorry, I encountered an error.", sender: 'ai' }));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 p-4 gap-4 font-inter">
      {/* Left Panel: Interaction Details (Read-Only) */}
      <div className="w-2/3 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
        <div className="bg-slate-50 border-b border-slate-200 p-4 px-6">
          <h1 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-indigo-600" />
            Log HCP Interaction
          </h1>
          <p className="text-sm text-slate-500 mt-1">Interaction details are automatically populated by the AI Assistant.</p>
        </div>
        
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">HCP Name</label>
              <input type="text" disabled value={interaction.hcp_name || ''} placeholder="e.g. Dr. Smith" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><Calendar className="w-4 h-4"/> Date</label>
              <input type="text" disabled value={interaction.date || ''} placeholder="YYYY-MM-DD" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75" />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><Clock className="w-4 h-4"/> Time</label>
              <input type="text" disabled value={interaction.time || ''} placeholder="HH:MM" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75" />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Interaction Type</label>
              <input type="text" disabled value={interaction.interaction_type || ''} placeholder="e.g. Meeting, Call" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75" />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Topics Discussed</label>
              <textarea disabled value={interaction.topics_discussed || ''} rows={3} placeholder="Key discussion points..." className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75 resize-none"></textarea>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Materials Shared</label>
              <div className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 flex flex-wrap gap-2 items-center">
                {interaction.materials_shared && interaction.materials_shared.length > 0 ? (
                  interaction.materials_shared.map((mat, i) => (
                    <span key={i} className="bg-indigo-100 text-indigo-800 text-xs px-2.5 py-1 rounded-full font-medium">{mat}</span>
                  ))
                ) : (
                  <span className="text-slate-400 text-sm">No materials added</span>
                )}
              </div>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><Smile className="w-4 h-4"/> Observed Sentiment</label>
              <input type="text" disabled value={interaction.sentiment || ''} placeholder="Positive / Neutral / Negative" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75" />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Outcomes</label>
              <textarea disabled value={interaction.outcomes || ''} rows={2} placeholder="Key outcomes..." className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75 resize-none"></textarea>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Follow-up Actions</label>
              <textarea disabled value={interaction.follow_up_actions || ''} rows={2} placeholder="Next steps..." className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 disabled:opacity-75 resize-none"></textarea>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel: AI Assistant Chat */}
      <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
        <div className="bg-indigo-600 p-4 px-6 flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-lg">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">AI Assistant</h2>
            <p className="text-indigo-100 text-xs">Log interaction via chat</p>
          </div>
        </div>

        <div className="flex-1 p-4 overflow-y-auto bg-slate-50 space-y-4">
          {chatHistory.length === 0 && (
            <div className="text-center text-slate-500 mt-10 text-sm">
              <p>Hi! I can help you log your HCP interaction.</p>
              <p className="mt-2 text-xs opacity-75">Try saying: "I met with Dr. Smith today and we discussed the new drug efficacy. He was very positive. We shared the Phase III brochure."</p>
            </div>
          )}
          {chatHistory.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm">
                <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-slate-200">
          <div className="relative flex items-center">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Describe interaction..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 pl-4 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            <button 
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="absolute right-2 p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
