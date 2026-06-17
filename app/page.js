"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Send, Users, UserCheck, AlertCircle, CheckCircle2, Loader2, MessageSquare } from 'lucide-react';

export default function Home() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState(new Set());
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [notification, setNotification] = useState(null); // { type: 'success' | 'error', text: '' }

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      showNotification('error', 'Failed to load employees from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type, text) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 5000);
  };

  const toggleSelection = (id) => {
    const newSelection = new Set(selectedEmployees);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedEmployees(newSelection);
  };

  const selectAll = () => {
    if (selectedEmployees.size === employees.length) {
      setSelectedEmployees(new Set());
    } else {
      setSelectedEmployees(new Set(employees.map(e => e.id)));
    }
  };

  const handleSend = async (mode) => {
    if (!message.trim()) {
      showNotification('error', 'Please enter a message to send.');
      return;
    }

    setSending(true);

    try {
      if (mode === 'all') {
        const res = await fetch('/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message })
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.error || 'Failed to send broadcast');
        
        showNotification('success', `Broadcast sent successfully! (${data.successCount} delivered, ${data.failureCount} failed)`);
        setMessage('');
      } else if (mode === 'selected') {
        if (selectedEmployees.size === 0) {
          showNotification('error', 'Please select at least one employee.');
          setSending(false);
          return;
        }

        let successCount = 0;
        let failureCount = 0;

        for (const employeeId of selectedEmployees) {
          const res = await fetch('/api/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, employee_id: employeeId })
          });
          if (res.ok) {
            successCount++;
          } else {
            failureCount++;
          }
        }
        
        showNotification('success', `Messages sent! (${successCount} delivered, ${failureCount} failed)`);
        setMessage('');
        setSelectedEmployees(new Set());
      }
    } catch (error) {
      console.error('Send error:', error);
      showNotification('error', error.message || 'An error occurred while sending messages.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 glass-panel p-6 rounded-2xl">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent flex items-center gap-3">
            <MessageSquare className="text-indigo-400" />
            Staff Notification Hub
          </h1>
          <p className="text-slate-400 mt-2">Manage your team and broadcast important updates instantly.</p>
        </div>
        <div className="flex items-center gap-4 bg-slate-900/50 p-3 rounded-xl border border-slate-700/50">
           <div className="flex flex-col items-center px-4 border-r border-slate-700/50">
             <span className="text-2xl font-bold text-white">{employees.length}</span>
             <span className="text-xs text-slate-400 uppercase tracking-wider">Total Staff</span>
           </div>
           <div className="flex flex-col items-center px-4">
             <span className="text-2xl font-bold text-indigo-400">{selectedEmployees.size}</span>
             <span className="text-xs text-slate-400 uppercase tracking-wider">Selected</span>
           </div>
        </div>
      </header>

      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-6 right-6 p-4 rounded-xl shadow-2xl border backdrop-blur-xl flex items-center gap-3 animate-in slide-in-from-top-10 z-50 ${
          notification.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
        }`}>
          {notification.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          <p className="font-medium">{notification.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Composer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-panel p-6 rounded-2xl flex flex-col h-full">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Send className="w-5 h-5 text-indigo-400" />
              Compose Message
            </h2>
            <textarea
              className="w-full flex-1 min-h-[200px] lg:min-h-[300px] bg-slate-900/50 border border-slate-700/50 rounded-xl p-4 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all resize-none"
              placeholder="Type your announcement here... Supports Telegram Markdown formatting."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => handleSend('all')}
                disabled={sending}
                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-medium py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Users className="w-5 h-5" />}
                Send to All
              </button>
              <button
                onClick={() => handleSend('selected')}
                disabled={sending || selectedEmployees.size === 0}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-medium py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserCheck className="w-5 h-5" />}
                Send Selected
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Employee Directory */}
        <div className="lg:col-span-7">
          <div className="glass-panel rounded-2xl overflow-hidden flex flex-col h-[600px]">
            <div className="p-6 border-b border-slate-700/50 flex items-center justify-between bg-slate-900/40">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-400" />
                Staff Directory
              </h2>
              <button
                onClick={selectAll}
                className="text-sm font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                {selectedEmployees.size === employees.length && employees.length > 0 ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2">
              {loading ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                  <p>Loading directory...</p>
                </div>
              ) : employees.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-2">
                    <Users className="w-8 h-8 text-slate-500" />
                  </div>
                  <p className="text-lg text-slate-300 font-medium">No staff members found.</p>
                  <p className="text-sm text-center max-w-sm">
                    Employees need to start the Telegram bot first using the <code className="bg-slate-800 px-1 py-0.5 rounded text-indigo-300">/start</code> command to appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {employees.map((employee) => (
                    <div
                      key={employee.id}
                      onClick={() => toggleSelection(employee.id)}
                      className={`group flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all ${
                        selectedEmployees.has(employee.id) 
                          ? 'bg-indigo-500/10 border border-indigo-500/30' 
                          : 'hover:bg-slate-800/50 border border-transparent'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded border flex items-center justify-center transition-colors ${
                        selectedEmployees.has(employee.id)
                          ? 'bg-indigo-500 border-indigo-500 text-white'
                          : 'border-slate-600 bg-slate-900 group-hover:border-slate-500'
                      }`}>
                        {selectedEmployees.has(employee.id) && <CheckCircle2 className="w-4 h-4" />}
                      </div>
                      
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center text-slate-300 font-medium uppercase shadow-inner">
                        {employee.full_name ? employee.full_name.charAt(0) : '?'}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="text-slate-200 font-medium truncate">{employee.full_name || 'Unknown User'}</h3>
                        <p className="text-slate-400 text-sm truncate">{employee.position || 'Staff'}</p>
                      </div>
                      
                      <div className="text-xs text-slate-500 text-right whitespace-nowrap">
                        Joined<br/>
                        {new Date(employee.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
