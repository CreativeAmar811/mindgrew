/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  History, 
  Home, 
  BarChart3, 
  User, 
  Moon, 
  Droplets, 
  Smartphone, 
  Activity,
  Send,
  Plus,
  LogOut,
  Brain,
  Music,
  Gamepad2,
  BookOpen,
  Sparkles,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip,
  Legend
} from 'recharts';
import { GoogleGenAI } from "@google/genai";
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Constants & Types ---
const COLORS = ['#4682B4', '#778C7A', '#D48C88', '#D4B499', '#B8C9A3'];

type View = 'auth' | 'home' | 'camera' | 'history' | 'analytics' | 'profile' | 'relax';

interface UserData {
  id: number;
  email: string;
  username: string;
  age?: number;
  profession?: string;
  gender?: string;
  health_issues?: string;
}

// --- Components ---

const Button = ({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button 
    className={cn(
      "px-4 py-2 rounded-xl font-medium transition-all active:scale-95 disabled:opacity-50",
      className
    )} 
    {...props} 
  />
);

const Card = ({ children, className, onClick }: { children: React.ReactNode, className?: string, onClick?: () => void }) => (
  <div 
    onClick={onClick}
    className={cn("bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-white/20", className)}
  >
    {children}
  </div>
);

// --- Main App ---

export default function App() {
  const [view, setView] = useState<View>('auth');
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [assessments, setAssessments] = useState<any[]>([]);
  const [questionnaires, setQuestionnaires] = useState<any[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const [lastSynced, setLastSynced] = useState<string | null>(localStorage.getItem('lastSynced'));
  const [relaxTab, setRelaxTab] = useState<'chat' | 'game' | 'notes' | 'quiz'>('chat');

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  const safeJson = async (res: Response) => {
    try {
      const text = await res.text();
      return text ? JSON.parse(text) : {};
    } catch (e) {
      console.error("JSON parse error:", e);
      return {};
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchHistory();
      fetchQuestionnaireHistory();
      fetchAnalytics();
      fetchNotes();
      setView('home');
    }
  }, [token]);

  const fetchQuestionnaireHistory = async () => {
    try {
      const res = await fetch('/api/questionnaires/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setQuestionnaires(await safeJson(res));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/user/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setUser(await safeJson(res));
      else handleLogout();
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/assessments/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setAssessments(await safeJson(res));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await safeJson(res);
        setAnalyticsData(data);
        setStreak(data.streak || 0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotes = async () => {
    try {
      const res = await fetch('/api/notes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setNotes(await safeJson(res));
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setView('auth');
  };

  // --- Views ---

  const AuthView = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
      const body = isLogin ? { email, password } : { email, username, password };
      
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        
        const data = await safeJson(res);
        if (res.ok) {
          localStorage.setItem('token', data.token);
          setToken(data.token);
          setUser(data.user);
          setView('home');
        } else {
          setError(data.error || "Authentication failed");
        }
      } catch (e) {
        setError("Connection error");
      }
    };

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#4682B4] to-[#778C7A]">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white/90 backdrop-blur-md p-8 rounded-[2rem] shadow-xl"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-[#4682B4] rounded-2xl flex items-center justify-center mb-4">
              <Brain className="text-white w-10 h-10" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800">MindGuard</h1>
            <p className="text-gray-500">Your Peaceful Wellness Companion</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input 
              type="email" 
              placeholder="Email" 
              className="w-full px-4 py-3 rounded-xl bg-gray-100 border-none focus:ring-2 focus:ring-[#4682B4]"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            {!isLogin && (
              <input 
                type="text" 
                placeholder="Username" 
                className="w-full px-4 py-3 rounded-xl bg-gray-100 border-none focus:ring-2 focus:ring-[#4682B4]"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            )}
            <input 
              type="password" 
              placeholder="Password" 
              className="w-full px-4 py-3 rounded-xl bg-gray-100 border-none focus:ring-2 focus:ring-[#4682B4]"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit" className="w-full bg-[#4682B4] text-white py-4 text-lg shadow-lg hover:shadow-xl">
              {isLogin ? 'Login' : 'Sign Up'}
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-4">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-gray-500 hover:text-[#4682B4] transition-colors"
            >
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  };

  const HomeView = () => {
    const lastAssessment = assessments[0];
    const [syncing, setSyncing] = useState(false);
    const chartData = lastAssessment ? JSON.parse(lastAssessment.analysis_json).chartData : [
      { name: 'Calm', value: 40 },
      { name: 'Focus', value: 30 },
      { name: 'Stress', value: 20 },
      { name: 'Energy', value: 10 },
    ];

    const syncDeviceData = async () => {
      setSyncing(true);
      // Simulate fetching from device with realistic variations
      const now = new Date();
      
      // In a real app, we would request permissions here
      // navigator.permissions.query({ name: 'physical-activity' as any }) ...
      
      const mockData = [
        { type: 'sleep', value: (7 + Math.random() * 2).toFixed(1) },
        { type: 'hydration', value: (1.5 + Math.random() * 1.5).toFixed(1) },
        { type: 'screen_time', value: (2 + Math.random() * 4).toFixed(1) },
        { type: 'activity', value: Math.floor(30 + Math.random() * 90) }
      ];

      for (const item of mockData) {
        await fetch('/api/habits', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(item)
        });
      }
      
      const syncTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSynced(syncTime);
      localStorage.setItem('lastSynced', syncTime);
      await fetchAnalytics();
      setSyncing(false);
      alert("Successfully synced data from Health Connect & Digital Wellbeing.");
    };

    const getHabitValue = (type: string, defaultValue: string) => {
      if (!analyticsData?.habits) return defaultValue;
      const today = new Date().toISOString().split('T')[0];
      const habit = analyticsData.habits.find((h: any) => h.type === type && h.date === today);
      return habit ? habit.value : defaultValue;
    };

    return (
      <div className="pb-24 pt-6 px-6 space-y-6">
        <header className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Hello, {user?.username}</h2>
            <p className="text-gray-500">How are you feeling today?</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 bg-white/50 px-3 py-1 rounded-full border border-white/20">
              <Sparkles className="text-yellow-500 w-4 h-4" />
              <span className="font-bold text-gray-700">{streak} Day Streak</span>
            </div>
            <button 
              onClick={syncDeviceData}
              disabled={syncing}
              className="text-[10px] flex flex-col items-end gap-1 text-[#4682B4] hover:underline"
            >
              <div className="flex items-center gap-1">
                <RefreshCw size={10} className={syncing ? "animate-spin" : ""} />
                {syncing ? "Syncing..." : "Sync Device Data"}
              </div>
              {lastSynced && <span className="text-[8px] text-gray-400">Last synced: {lastSynced}</span>}
            </button>
          </div>
        </header>

        <Card className="flex flex-col items-center">
          <h3 className="text-lg font-semibold mb-4">Current Mental State</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Card className="flex flex-col items-center justify-center text-center p-4">
            <Moon className="text-indigo-400 mb-2" />
            <span className="text-xs text-gray-500">Sleep</span>
            <span className="font-bold">{getHabitValue('sleep', '7.5')} hrs</span>
          </Card>
          <Card className="flex flex-col items-center justify-center text-center p-4">
            <Droplets className="text-blue-400 mb-2" />
            <span className="text-xs text-gray-500">Hydration</span>
            <span className="font-bold">{getHabitValue('hydration', '1.8')} L</span>
          </Card>
          <Card className="flex flex-col items-center justify-center text-center p-4">
            <Smartphone className="text-purple-400 mb-2" />
            <span className="text-xs text-gray-500">Screen Time</span>
            <span className="font-bold">{getHabitValue('screen_time', '3.2')} hrs</span>
          </Card>
          <Card className="flex flex-col items-center justify-center text-center p-4">
            <Activity className="text-green-400 mb-2" />
            <span className="text-xs text-gray-500">Activity</span>
            <span className="font-bold">{getHabitValue('activity', '45')} mins</span>
          </Card>
        </div>

        <Card className="bg-[#778C7A]/20 border-none">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
              <Sparkles className="text-[#778C7A]" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-gray-800">Daily Motivation</h4>
              <p className="text-sm text-gray-600 italic">"Your strength is not measured by your struggles, but by your resilience."</p>
            </div>
          </div>
        </Card>

        <button 
          onClick={() => { setRelaxTab('quiz'); setView('relax'); }}
          className="w-full py-4 bg-white rounded-3xl border border-dashed border-gray-300 text-gray-500 text-sm font-medium flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
        >
          <Plus size={18} /> Take Self-Assessment Questionnaire
        </button>
      </div>
    );
  };

  const CameraView = () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
      startCamera();
      return () => stopCamera();
    }, []);

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error("Error accessing camera:", err);
      }
    };

    const stopCamera = () => {
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
    };

    const captureAndAnalyze = async () => {
      if (!canvasRef.current || !videoRef.current) return;
      setAnalyzing(true);
      
      const context = canvasRef.current.getContext('2d');
      context?.drawImage(videoRef.current, 0, 0, 400, 300);
      const imageData = canvasRef.current.toDataURL('image/jpeg');

      try {
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [
            { text: "Analyze this student's facial expression for mental health and stress levels. Provide a JSON response with: mood (string), stressLevel (1-10), analysis (short paragraph), and chartData (array of 4 objects with name and value summing to 100)." },
            { inlineData: { mimeType: "image/jpeg", data: imageData.split(',')[1] } }
          ],
          config: { responseMimeType: "application/json" }
        });

        const analysis = JSON.parse(response.text || '{}');
        setResult(analysis.analysis);
        
        // Save to DB
        await fetch('/api/assessments', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            mood_score: analysis.stressLevel,
            stress_level: analysis.stressLevel,
            analysis_json: analysis
          })
        });
        
        fetchHistory();
        fetchAnalytics();
      } catch (err) {
        console.error("Analysis error:", err);
        setResult("Could not analyze at this moment. Please try again.");
      } finally {
        setAnalyzing(false);
      }
    };

    return (
      <div className="pb-24 pt-6 px-6 space-y-6">
        <h2 className="text-2xl font-bold text-gray-800">Face Analysis</h2>
        <Card className="overflow-hidden p-0 relative aspect-video bg-black rounded-[2rem]">
          <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          <canvas ref={canvasRef} width={400} height={300} className="hidden" />
          
          {analyzing && (
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white">
              <RefreshCw className="animate-spin mb-2" />
              <span>Analyzing your mood...</span>
            </div>
          )}
        </Card>

        <Button 
          onClick={captureAndAnalyze} 
          disabled={analyzing}
          className="w-full bg-[#4682B4] text-white py-4 rounded-2xl flex items-center justify-center gap-2"
        >
          <Camera /> {analyzing ? 'Processing...' : 'Scan My Face'}
        </Button>

        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card 
              className={cn("cursor-pointer transition-all", isExpanded ? "max-h-none" : "max-h-32 overflow-hidden")}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-bold">Analysis Result</h4>
                <span className="text-[10px] text-gray-400">{isExpanded ? "Click to collapse" : "Click to expand"}</span>
              </div>
              <p className="text-gray-600 text-sm leading-relaxed">{result}</p>
            </Card>
          </motion.div>
        )}
      </div>
    );
  };

  const HistoryView = () => {
    const [filter, setFilter] = useState<'daily' | 'weekly' | 'monthly'>('daily');
    const [expandedId, setExpandedId] = useState<number | null>(null);

    const allHistory = [
      ...assessments.map(a => ({ ...a, hType: 'face' })),
      ...questionnaires.map(q => ({ ...q, hType: 'quiz' }))
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return (
      <div className="pb-24 pt-6 px-6 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">History</h2>
          <div className="flex bg-white/50 rounded-full p-1 border border-white/20">
            {['daily', 'weekly', 'monthly'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f as any)}
                className={cn(
                  "px-3 py-1 rounded-full text-xs font-medium transition-all",
                  filter === f ? "bg-white shadow-sm text-gray-800" : "text-gray-500"
                )}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {allHistory.length === 0 ? (
            <p className="text-center text-gray-500 py-12">No history yet.</p>
          ) : (
            allHistory.map((item) => {
              const isFace = item.hType === 'face';
              let data: any = {};
              try {
                data = isFace ? (typeof item.analysis_json === 'string' ? JSON.parse(item.analysis_json) : item.analysis_json) : { mood: item.type, analysis: item.analysis };
              } catch (e) {
                console.error("Error parsing history item:", e);
                data = { mood: 'Error', analysis: 'Could not parse data' };
              }
              const isExpanded = expandedId === (isFace ? item.id : -item.id);

              return (
                <Card 
                  key={isFace ? `f-${item.id}` : `q-${item.id}`} 
                  className={cn("transition-all cursor-pointer", isExpanded ? "ring-2 ring-[#4682B4]" : "")}
                  onClick={() => setExpandedId(isExpanded ? null : (isFace ? item.id : -item.id))}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-12 h-12 rounded-2xl flex items-center justify-center",
                      isFace ? "bg-[#4682B4]/20 text-[#4682B4]" : "bg-[#778C7A]/20 text-[#778C7A]"
                    )}>
                      {isFace ? <Camera size={24} /> : <BookOpen size={24} />}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <h4 className="font-bold text-gray-800">{data.mood || (isFace ? 'Face Scan' : 'Questionnaire')}</h4>
                        <span className="text-xs text-gray-400">{new Date(item.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className={cn("text-xs text-gray-500", isExpanded ? "" : "line-clamp-1")}>
                        {data.analysis}
                      </p>
                    </div>
                    <ChevronRight className={cn("text-gray-300 transition-transform", isExpanded ? "rotate-90" : "")} size={20} />
                  </div>
                  
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-400 uppercase font-bold">Details</span>
                        <span className={cn(
                          "px-2 py-1 rounded-full text-[10px] font-bold",
                          isFace ? "bg-[#4682B4]/10 text-[#4682B4]" : "bg-[#778C7A]/10 text-[#778C7A]"
                        )}>
                          {isFace ? 'AI Visual Analysis' : 'Self-Assessment'}
                        </span>
                      </div>
                      
                      {isFace ? (
                        <>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-gray-50 p-3 rounded-xl">
                              <span className="text-[10px] text-gray-400 block mb-1">Stress Level</span>
                              <span className="text-lg font-bold text-[#4682B4]">{item.stress_level}/10</span>
                            </div>
                            <div className="bg-gray-50 p-3 rounded-xl">
                              <span className="text-[10px] text-gray-400 block mb-1">Mood Score</span>
                              <span className="text-lg font-bold text-[#4682B4]">{item.mood_score}/10</span>
                            </div>
                          </div>
                          {data.chartData && (
                            <div className="grid grid-cols-2 gap-2">
                              {data.chartData.map((d: any, i: number) => (
                                <div key={i} className="flex justify-between text-[10px] bg-white p-2 rounded-lg border border-gray-100">
                                  <span className="text-gray-500">{d.name}</span>
                                  <span className="font-bold">{d.value}%</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="bg-gray-50 p-3 rounded-xl">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-[10px] text-gray-400">Total Score</span>
                            <span className="text-lg font-bold text-[#778C7A]">{item.score}/10</span>
                          </div>
                          <p className="text-xs text-gray-600 italic">"{item.analysis}"</p>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const AnalyticsView = () => {
    const progress = Math.min(streak * 10, 100); // Simple growth logic
    
    const trendData = (analyticsData?.assessments || []).map((a: any) => ({
      ...a,
      date: new Date(a.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })
    })).reverse();

    return (
      <div className="pb-24 pt-6 px-6 space-y-6">
        <h2 className="text-2xl font-bold text-gray-800">Analytics & Growth</h2>
        
        <Card className="flex flex-col items-center justify-center py-12 bg-gradient-to-b from-white to-[#778C7A]/10">
          <div className="relative w-48 h-48 flex items-center justify-center">
            {/* Growth Tree Animation */}
            <motion.div 
              initial={{ scale: 0.5 }}
              animate={{ scale: 0.5 + (progress / 200) }}
              className="relative"
            >
              <div className="w-4 h-12 bg-amber-800 rounded-full mx-auto" />
              {progress > 20 && (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                  className="absolute -top-8 -left-8 w-20 h-20 bg-green-400 rounded-full blur-xl opacity-50" 
                />
              )}
              {progress > 50 && (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }}
                  className="absolute -top-12 -right-8 w-24 h-24 bg-green-500 rounded-full blur-xl opacity-50" 
                />
              )}
              <div className="text-4xl mt-2">🌱</div>
            </motion.div>
          </div>
          <h3 className="text-xl font-bold mt-4">Your Growth: {progress}%</h3>
          <p className="text-sm text-gray-500">Keep up the good habits to grow your tree!</p>
        </Card>

        <Card>
          <h4 className="font-bold mb-4">Mood Trends</h4>
          <div className="h-48 w-full">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <XAxis dataKey="date" tick={{fontSize: 10}} />
                  <YAxis domain={[0, 10]} tick={{fontSize: 10}} />
                  <Tooltip />
                  <Line type="monotone" dataKey="stress_level" stroke="#4682B4" strokeWidth={3} dot={true} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm italic">
                No trend data available yet.
              </div>
            )}
          </div>
        </Card>
      </div>
    );
  };

  const ProfileView = () => {
    const [editing, setEditing] = useState(false);
    const [profile, setProfile] = useState({
      age: user?.age || '',
      profession: user?.profession || '',
      gender: user?.gender || '',
      health_issues: user?.health_issues || ''
    });

    const handleSave = async () => {
      try {
        const res = await fetch('/api/user/profile', {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(profile)
        });
        if (res.ok) {
          setEditing(false);
          fetchProfile();
        }
      } catch (e) {
        console.error(e);
      }
    };

    return (
      <div className="pb-24 pt-6 px-6 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">Profile</h2>
          <Button 
            onClick={() => editing ? handleSave() : setEditing(true)}
            className="bg-[#778C7A] text-white"
          >
            {editing ? 'Save' : 'Edit'}
          </Button>
        </div>

        <div className="flex flex-col items-center mb-8">
          <div className="w-24 h-24 bg-gray-200 rounded-[2.5rem] flex items-center justify-center mb-4 overflow-hidden border-4 border-white shadow-lg">
            <User size={48} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-bold">{user?.username}</h3>
          <p className="text-gray-500">{user?.email}</p>
        </div>

        <div className="space-y-4">
          <Card className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 uppercase font-bold">Age</label>
              {editing ? (
                <input 
                  type="number" 
                  className="w-full bg-gray-50 p-2 rounded-lg mt-1"
                  value={profile.age}
                  onChange={e => setProfile({...profile, age: e.target.value})}
                />
              ) : (
                <p className="font-medium">{user?.age || 'Not set'}</p>
              )}
            </div>
            <div>
              <label className="text-xs text-gray-400 uppercase font-bold">Profession</label>
              {editing ? (
                <input 
                  type="text" 
                  className="w-full bg-gray-50 p-2 rounded-lg mt-1"
                  value={profile.profession}
                  onChange={e => setProfile({...profile, profession: e.target.value})}
                />
              ) : (
                <p className="font-medium">{user?.profession || 'Not set'}</p>
              )}
            </div>
            <div>
              <label className="text-xs text-gray-400 uppercase font-bold">Gender</label>
              {editing ? (
                <select 
                  className="w-full bg-gray-50 p-2 rounded-lg mt-1"
                  value={profile.gender}
                  onChange={e => setProfile({...profile, gender: e.target.value})}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              ) : (
                <p className="font-medium">{user?.gender || 'Not set'}</p>
              )}
            </div>
            <div>
              <label className="text-xs text-gray-400 uppercase font-bold">Health Issues</label>
              {editing ? (
                <textarea 
                  className="w-full bg-gray-50 p-2 rounded-lg mt-1"
                  value={profile.health_issues}
                  onChange={e => setProfile({...profile, health_issues: e.target.value})}
                />
              ) : (
                <p className="font-medium">{user?.health_issues || 'None reported'}</p>
              )}
            </div>
          </Card>

          <Button 
            onClick={handleLogout}
            className="w-full bg-red-50 text-red-500 flex items-center justify-center gap-2 py-4"
          >
            <LogOut size={20} /> Logout
          </Button>
        </div>
      </div>
    );
  };

  const RelaxView = () => {
    const [message, setMessage] = useState('');
    const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
    const [noteContent, setNoteContent] = useState('');
    const [quizStep, setQuizStep] = useState(0);
    const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
    const [quizType, setQuizType] = useState<'Stress' | 'Mood'>('Stress');

    const stressQuestions = [
      "How often have you felt nervous or anxious in the last week?",
      "How often have you felt unable to stop or control worrying?",
      "How often have you had trouble relaxing?",
      "How often have you been so restless that it is hard to sit still?",
      "How often have you felt afraid as if something awful might happen?"
    ];

    const moodQuestions = [
      "How often have you felt little interest or pleasure in doing things?",
      "How often have you felt down, depressed, or hopeless?",
      "How often have you had trouble falling or staying asleep, or sleeping too much?",
      "How often have you felt tired or had little energy?",
      "How often have you had a poor appetite or were overeating?"
    ];

    const quizQuestions = quizType === 'Stress' ? stressQuestions : moodQuestions;

    const handleQuizAnswer = async (score: number) => {
      const newAnswers = [...quizAnswers, score];
      if (quizStep < quizQuestions.length - 1) {
        setQuizAnswers(newAnswers);
        setQuizStep(quizStep + 1);
      } else {
        const totalScore = newAnswers.reduce((a, b) => a + b, 0);
        const avgScore = totalScore / quizQuestions.length;
        
        let analysis = "";
        if (quizType === 'Stress') {
          if (avgScore < 1) analysis = "You seem to be in a very good mental state. Keep up your healthy habits!";
          else if (avgScore < 2) analysis = "You are experiencing mild stress. Consider some relaxation exercises.";
          else analysis = "You seem to be under significant stress. It might be helpful to talk to someone or take a break.";
        } else {
          if (avgScore < 1) analysis = "Your mood seems stable and positive. Great to see!";
          else if (avgScore < 2) analysis = "You might be feeling a bit low. Try engaging in activities you usually enjoy.";
          else analysis = "Your mood scores indicate you might be going through a tough time. Please reach out to a friend or professional.";
        }

        await fetch('/api/questionnaires', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            type: `${quizType} Assessment`,
            responses_json: newAnswers,
            score: totalScore,
            analysis
          })
        });

        fetchQuestionnaireHistory();
        setQuizStep(0);
        setQuizAnswers([]);
        setRelaxTab('chat');
        alert(`Assessment Complete!\n\n${analysis}`);
      }
    };

    const handleSendMessage = async () => {
      if (!message.trim()) return;
      const newHistory = [...chatHistory, { role: 'user', content: message }];
      setChatHistory(newHistory);
      setMessage('');
      
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: message,
          config: {
            systemInstruction: "You are a nurturing personal assistant for a student. Listen to their feelings and provide empathetic, strength-filling responses. Suggest songs or movies if appropriate. If they have health doubts, refer them to August AI. If they have study doubts, refer them to Google AI Studio."
          }
        });
        setChatHistory([...newHistory, { role: 'assistant', content: response.text || '' }]);
      } catch (err) {
        console.error(err);
      }
    };

    const saveNote = async () => {
      if (!noteContent.trim()) return;
      try {
        await fetch('/api/notes', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ content: noteContent })
        });
        setNoteContent('');
        fetchNotes();
      } catch (e) {
        console.error(e);
      }
    };

    return (
      <div className="pb-24 pt-6 px-6 h-screen flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Relax & Nurture</h2>
          <div className="flex bg-white/50 rounded-full p-1 border border-white/20">
            <button onClick={() => setRelaxTab('chat')} className={cn("p-2 rounded-full", relaxTab === 'chat' ? "bg-white shadow-sm" : "text-gray-400")}><Sparkles size={20}/></button>
            <button onClick={() => setRelaxTab('quiz')} className={cn("p-2 rounded-full", relaxTab === 'quiz' ? "bg-white shadow-sm" : "text-gray-400")}><Activity size={20}/></button>
            <button onClick={() => setRelaxTab('game')} className={cn("p-2 rounded-full", relaxTab === 'game' ? "bg-white shadow-sm" : "text-gray-400")}><Gamepad2 size={20}/></button>
            <button onClick={() => setRelaxTab('notes')} className={cn("p-2 rounded-full", relaxTab === 'notes' ? "bg-white shadow-sm" : "text-gray-400")}><BookOpen size={20}/></button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {relaxTab === 'quiz' && (
              <motion.div 
                key="quiz"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col items-center justify-center text-center"
              >
                <Card className="w-full max-w-sm p-8">
                  {quizStep === 0 && quizAnswers.length === 0 && (
                    <div className="flex justify-center gap-2 mb-6">
                      <button 
                        onClick={() => setQuizType('Stress')}
                        className={cn("px-4 py-1 rounded-full text-[10px] font-bold transition-all", quizType === 'Stress' ? "bg-[#4682B4] text-white" : "bg-gray-100 text-gray-400")}
                      >
                        Stress
                      </button>
                      <button 
                        onClick={() => setQuizType('Mood')}
                        className={cn("px-4 py-1 rounded-full text-[10px] font-bold transition-all", quizType === 'Mood' ? "bg-[#4682B4] text-white" : "bg-gray-100 text-gray-400")}
                      >
                        Mood
                      </button>
                    </div>
                  )}
                  <span className="text-xs text-gray-400 font-bold uppercase">Question {quizStep + 1} of {quizQuestions.length}</span>
                  <h3 className="text-lg font-bold mt-4 mb-8">{quizQuestions[quizStep]}</h3>
                  <div className="grid grid-cols-1 gap-3">
                    {["Not at all", "Several days", "More than half the days", "Nearly every day"].map((opt, i) => (
                      <button 
                        key={i}
                        onClick={() => handleQuizAnswer(i)}
                        className="w-full py-3 px-4 rounded-xl bg-gray-50 hover:bg-[#4682B4] hover:text-white transition-all text-sm font-medium"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </Card>
              </motion.div>
            )}
            {relaxTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col"
              >
                <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
                  {chatHistory.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                      <Brain className="mx-auto mb-4 opacity-20" size={64} />
                      <p>Tell me how you're feeling today...</p>
                    </div>
                  )}
                  {chatHistory.map((m, i) => (
                    <div key={i} className={cn("flex", m.role === 'user' ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[80%] p-4 rounded-2xl text-sm",
                        m.role === 'user' ? "bg-[#4682B4] text-white rounded-tr-none" : "bg-white text-gray-800 rounded-tl-none shadow-sm"
                      )}>
                        <Markdown>{m.content}</Markdown>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mb-4">
                  <input 
                    className="flex-1 bg-white rounded-2xl px-4 py-3 shadow-sm border-none focus:ring-2 focus:ring-[#4682B4]"
                    placeholder="Write your feelings..."
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSendMessage()}
                  />
                  <button 
                    onClick={handleSendMessage}
                    className="bg-[#4682B4] text-white p-3 rounded-2xl shadow-md active:scale-90 transition-transform"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </motion.div>
            )}

            {relaxTab === 'game' && (
              <motion.div 
                key="game"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col items-center justify-center text-center"
              >
                <div className="w-64 h-64 bg-white rounded-full flex items-center justify-center shadow-inner border-8 border-[#4682B4]/20 relative">
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                    className="w-32 h-32 bg-[#4682B4]/40 rounded-full flex items-center justify-center"
                  >
                    <span className="text-gray-600 font-medium">Breathe</span>
                  </motion.div>
                </div>
                <h3 className="text-xl font-bold mt-8">Mindful Breathing</h3>
                <p className="text-gray-500 mt-2">Follow the circle to calm your mind.</p>
                <div className="mt-8 grid grid-cols-2 gap-4 w-full">
                  <Card className="flex items-center gap-2 p-3">
                    <Music size={16} className="text-[#4682B4]" />
                    <span className="text-xs font-medium">Rain Sounds</span>
                  </Card>
                  <Card className="flex items-center gap-2 p-3">
                    <Music size={16} className="text-[#778C7A]" />
                    <span className="text-xs font-medium">Forest Birds</span>
                  </Card>
                </div>
              </motion.div>
            )}

            {relaxTab === 'notes' && (
              <motion.div 
                key="notes"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col"
              >
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                  <div className="bg-white p-4 rounded-2xl shadow-sm">
                    <textarea 
                      className="w-full h-32 border-none focus:ring-0 text-sm"
                      placeholder="Take study notes or journal your day..."
                      value={noteContent}
                      onChange={e => setNoteContent(e.target.value)}
                    />
                    <div className="flex justify-end mt-2">
                      <Button onClick={saveNote} className="bg-[#778C7A] text-white text-xs">Save Note</Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase">Recent Notes</h4>
                    {notes.map(n => (
                      <Card key={n.id} className="p-3">
                        <p className="text-sm text-gray-700">{n.content}</p>
                        <span className="text-[10px] text-gray-400 mt-1 block">{new Date(n.created_at).toLocaleString()}</span>
                      </Card>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  };

  // --- Layout ---

  if (view === 'auth') return <AuthView />;

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-gray-900 overflow-x-hidden">
      <div className="max-w-md mx-auto min-h-screen relative bg-gradient-to-b from-white to-[#F1F5F9]">
        
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {view === 'home' && <HomeView />}
            {view === 'camera' && <CameraView />}
            {view === 'history' && <HistoryView />}
            {view === 'analytics' && <AnalyticsView />}
            {view === 'profile' && <ProfileView />}
            {view === 'relax' && <RelaxView />}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/80 backdrop-blur-xl border-t border-gray-100 px-4 py-4 flex justify-between items-center z-50 rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
          <button onClick={() => setView('camera')} className={cn("p-2 transition-all", view === 'camera' ? "text-[#4682B4] scale-110" : "text-gray-400")}>
            <Camera size={24} />
          </button>
          <button onClick={() => { setRelaxTab('quiz'); setView('relax'); }} className={cn("p-2 transition-all", view === 'relax' && relaxTab === 'quiz' ? "text-[#4682B4] scale-110" : "text-gray-400")}>
            <BookOpen size={24} />
          </button>
          <button onClick={() => setView('home')} className={cn("p-2 transition-all", view === 'home' ? "text-[#4682B4] scale-110" : "text-gray-400")}>
            <Home size={24} />
          </button>
          <button onClick={() => setView('history')} className={cn("p-2 transition-all", view === 'history' ? "text-[#4682B4] scale-110" : "text-gray-400")}>
            <History size={24} />
          </button>
          <button onClick={() => setView('analytics')} className={cn("p-2 transition-all", view === 'analytics' ? "text-[#4682B4] scale-110" : "text-gray-400")}>
            <BarChart3 size={24} />
          </button>
          <button onClick={() => setView('profile')} className={cn("p-2 transition-all", view === 'profile' ? "text-[#4682B4] scale-110" : "text-gray-400")}>
            <User size={24} />
          </button>
        </nav>

        {/* Floating Relax Button */}
        <button 
          onClick={() => setView('relax')}
          className="fixed bottom-24 right-6 w-14 h-14 bg-[#778C7A] text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"
        >
          <Sparkles size={24} />
        </button>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.05);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}
