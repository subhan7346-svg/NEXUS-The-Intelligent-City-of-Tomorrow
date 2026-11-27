import React, { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useCity } from '../contexts/CityContext';

const SUGGESTED_QUESTIONS = [
  'What is the current traffic situation?',
  'Which district has the highest pollution?',
  'How much electricity is being consumed?',
  'Which roads are congested?',
  'What happens if energy demand increases by 30%?',
  'How can we reduce city pollution?',
];

export const AiAssistantPage: React.FC = () => {
  const { chatMessages, aiLoading, sendAiMessage, cityState } = useCity();
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiLoading) return;
    const text = input;
    setInput('');
    await sendAiMessage(text);
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto flex flex-col h-[calc(100vh-4rem)] gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-violet-400">Server-Side AI Urban Intelligence · Live Digital Twin Context</p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-white mt-1">
            NEXUS AI Assistant
          </h1>
        </div>
        {cityState && (
          <div className="text-xs font-mono tabular-nums text-slate-400">
            Score {cityState.cityScore}/100 · Demand {cityState.energy.totalDemandMw} MW · AQI {cityState.environment.cityAqi}
          </div>
        )}
      </div>

      {/* Quick Questions */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            disabled={aiLoading}
            onClick={() => sendAiMessage(q)}
            className="px-3 py-1.5 rounded-lg bg-[#0B1120] border border-white/10 hover:border-cyan-400/50 text-xs text-slate-300 hover:text-white transition-colors disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation Container */}
      <div className="flex-1 min-h-0 rounded-xl bg-[#0B1120] border border-white/10 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-3xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-cyan-500 text-slate-950 font-medium'
                    : 'bg-slate-900/90 border border-white/10 text-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 text-xs mb-1.5 opacity-80">
                  {msg.role === 'assistant' ? (
                    <>
                      <Bot className="w-3.5 h-3.5 text-cyan-400" />
                      <span>NEXUS AI</span>
                      {msg.source && (
                        <>
                          <span>·</span>
                          <span>{msg.source === 'gemini' ? 'Gemini Engine' : 'Analytical Engine'}</span>
                        </>
                      )}
                    </>
                  ) : (
                    <span>City Operator</span>
                  )}
                </div>
                <div className="whitespace-pre-line">{msg.content}</div>

                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-white/10 space-y-1">
                    <div className="text-xs font-medium text-cyan-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Recommended Actions
                    </div>
                    {msg.recommendations.map((rec, idx) => (
                      <div key={idx} className="text-xs text-slate-300">
                        • {rec}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {aiLoading && (
            <div className="flex items-start">
              <div className="rounded-xl px-4 py-3 bg-slate-900/90 border border-white/10 text-xs text-slate-300">
                Analyzing live simulated city telemetry...
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-white/10 bg-[#080D1A] flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask NEXUS AI about traffic, pollution, energy demand, or emergency readiness..."
            className="flex-1 bg-slate-900 border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={aiLoading || !input.trim()}
            className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            Send <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
