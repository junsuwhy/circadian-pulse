import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithCustomToken, User } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, query, onSnapshot } from 'firebase/firestore';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Calendar, Save, Activity, Pill, Moon, AlertTriangle, Plus, Minus, ClipboardList, Info
} from 'lucide-react';

// --- Firebase Configuration ---
// 從環境變數或 window 物件讀取配置
declare global {
  interface Window {
    __firebase_config?: string;
    __app_id?: string;
    __initial_auth_token?: string;
  }
}

const getFirebaseConfig = () => {
  // 優先使用環境變數（建置時注入）
  if (import.meta.env.VITE_FIREBASE_CONFIG) {
    return JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
  }
  // 其次使用 window 物件（執行時注入）
  if (typeof window !== 'undefined' && window.__firebase_config) {
    return JSON.parse(window.__firebase_config);
  }
  // 預設值（僅供開發測試）
  return {
    apiKey: "demo",
    authDomain: "demo.firebaseapp.com",
    projectId: "demo",
    storageBucket: "demo.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:demo"
  };
};

const firebaseConfig = getFirebaseConfig();
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const getAppId = () => {
  return import.meta.env.VITE_APP_ID || 
         (typeof window !== 'undefined' && window.__app_id) || 
         'bipolar-health-monitor';
};

const appId = getAppId();

// --- Morandi Color Palette ---
const colors = {
  bg: '#F2F0EB',      // 暖沙色底
  card: '#FFFFFF',
  sage: '#8E9775',    // 莫蘭迪綠 (主色)
  blue: '#92A9BD',    // 灰藍色
  clay: '#D3AD94',    // 黏土色
  slate: '#6B705C',   // 深石灰綠 (文字)
  warn: '#E29578',    // 溫和珊瑚粉 (警告)
};

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [logs, setLogs] = useState({});
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');

  const initialForm = {
    sleepHours: 6.0,
    wakeClarity: 1, 
    moodTension: 0, 
    thoughtSpeed: 0, 
    concentration: 1, 
    negativeThoughts: 0, 
    seroquel: 25,
    rivotril: 0.25,
    gaba: 1,
    calcium: 1,
    notes: ''
  };

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const initialAuthToken = import.meta.env.VITE_INITIAL_AUTH_TOKEN || 
                                 (typeof window !== 'undefined' && window.__initial_auth_token);
        if (initialAuthToken) {
          await signInWithCustomToken(auth, initialAuthToken);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'artifacts', appId, 'users', user.uid, 'daily_logs'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allLogs = {};
      snapshot.forEach((doc) => {
        allLogs[doc.id] = doc.data();
      });
      setLogs(allLogs);
      setLoading(false);
      if (allLogs[selectedDate]) setFormData(allLogs[selectedDate]);
    }, (error) => {
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (logs[selectedDate]) {
      setFormData(logs[selectedDate]);
    } else {
      setFormData(prev => ({ 
        ...initialForm, 
        seroquel: prev.seroquel, 
        rivotril: prev.rivotril, 
        gaba: prev.gaba, 
        calcium: prev.calcium 
      }));
    }
  }, [selectedDate, logs]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setSaveStatus('處理中...');
    try {
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'daily_logs', selectedDate), {
        ...formData,
        timestamp: new Date().toISOString()
      });
      setSaveStatus('已安全儲存');
      setTimeout(() => setSaveStatus(''), 3000);
    } catch (error) {
      setSaveStatus('儲存失敗');
    } finally {
      setIsSaving(false);
    }
  };

  const adjustValue = (field, step, min = 0) => {
    setFormData(prev => ({
      ...prev,
      [field]: Math.max(min, Math.round((prev[field] + step) * 100) / 100)
    }));
  };

  const getScoreStyle = (value, type = 'bad-is-high') => {
    const isBad = type === 'bad-is-high' ? value > 0 : value < 2;
    if (value === 0) return type === 'bad-is-high' ? 'bg-[#E9EDC9] text-[#6B705C]' : 'bg-[#F9DCC4] text-[#8E5D52]';
    if (value === 1) return 'bg-[#F2E9E4] text-[#4A4E69]';
    return type === 'bad-is-high' ? 'bg-[#F9DCC4] text-[#8E5D52]' : 'bg-[#E9EDC9] text-[#6B705C]';
  };

  const chartData = Object.keys(logs)
    .sort()
    .slice(-7)
    .map(date => ({
      date: date.slice(5),
      '情緒': logs[date].moodTension,
      '思維': logs[date].thoughtSpeed,
      '負面': logs[date].negativeThoughts,
    }));

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen" style={{backgroundColor: colors.bg}}>
      <Activity className="animate-spin text-[#8E9775]" />
    </div>
  );

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: colors.bg, color: colors.slate}}>
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-3">
              <span className="w-2 h-8 rounded-full" style={{backgroundColor: colors.sage}}></span>
              身心健康節律監控
            </h1>
            <p className="text-sm opacity-60 mt-1">溫和觀察，尋找最穩定的自我頻率</p>
          </div>
          <div className="flex items-center gap-3 bg-white/50 backdrop-blur-sm p-2 rounded-2xl border border-white">
            <Calendar className="w-4 h-4 opacity-40" />
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-none focus:ring-0 text-sm font-medium cursor-pointer"
            />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 space-y-8">
            
            {/* 1. 狀態評估 */}
            <section className="bg-white rounded-[2rem] p-8 shadow-sm border border-white/20">
              <div className="flex items-center gap-2 mb-8 border-b border-slate-50 pb-4">
                <ClipboardList className="w-4 h-4 opacity-40" />
                <h2 className="text-sm font-bold uppercase tracking-widest opacity-60">神經狀態指標 (0-2)</h2>
              </div>
              
              <div className="space-y-8">
                {[
                  { label: '睡眠後清醒感', field: 'wakeClarity', options: ['舒緩/累', '普通', '異常清醒'], type: 'bad-is-high' },
                  { label: '情緒張力', field: 'moodTension', options: ['平穩', '微緊繃', '明顯焦躁'], type: 'bad-is-high' },
                  { label: '思考速度', field: 'thoughtSpeed', options: ['規律', '正常', '變快/跳躍'], type: 'bad-is-high' },
                  { label: '專注力', field: 'concentration', options: ['渙散', '尚可', '高度集中'], type: 'good-is-high' },
                ].map((item) => (
                  <div key={item.field} className="space-y-4">
                    <div className="flex justify-between items-baseline">
                      <span className="text-base font-medium">{item.label}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${getScoreStyle(formData[item.field], item.type)}`}>
                        {item.options[formData[item.field]]}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {[0, 1, 2].map((val) => (
                        <button
                          key={val}
                          onClick={() => setFormData({ ...formData, [item.field]: val })}
                          className={`flex-1 py-4 rounded-2xl transition-all text-sm font-bold ${
                            formData[item.field] === val 
                              ? 'bg-[#8E9775] text-white shadow-inner' 
                              : 'bg-[#F2F0EB] text-[#6B705C] hover:bg-[#E9E7E0]'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. 藥物紀錄 - 關鍵微調 */}
            <section className="bg-white rounded-[2rem] p-8 shadow-sm border border-white/20">
              <div className="flex items-center gap-2 mb-8 border-b border-slate-50 pb-4">
                <Pill className="w-4 h-4 opacity-40" />
                <h2 className="text-sm font-bold uppercase tracking-widest opacity-60">藥物與補充品微調</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-slate-400">處方藥 (按鍵微調)</h3>
                  {/* Seroquel */}
                  <div className="space-y-3">
                    <label className="text-sm block text-slate-500">思樂康 Seroquel (mg)</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => adjustValue('seroquel', -25)} className="p-3 bg-[#F2F0EB] rounded-xl hover:bg-[#E9E7E0]"><Minus size={16}/></button>
                      <input type="number" readOnly value={formData.seroquel} className="flex-1 text-center bg-transparent border-none text-xl font-bold" />
                      <button onClick={() => adjustValue('seroquel', 25)} className="p-3 bg-[#F2F0EB] rounded-xl hover:bg-[#E9E7E0]"><Plus size={16}/></button>
                    </div>
                  </div>
                  {/* Rivotril */}
                  <div className="space-y-3">
                    <label className="text-sm block text-slate-500">立富全 Rivotril (顆)</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => adjustValue('rivotril', -0.25)} className="p-3 bg-[#F2F0EB] rounded-xl hover:bg-[#E9E7E0]"><Minus size={16}/></button>
                      <input type="number" readOnly value={formData.rivotril} className="flex-1 text-center bg-transparent border-none text-xl font-bold" />
                      <button onClick={() => adjustValue('rivotril', 0.25)} className="p-3 bg-[#F2F0EB] rounded-xl hover:bg-[#E9E7E0]"><Plus size={16}/></button>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-slate-400">日常補給</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-slate-400 block mb-2">GABA</label>
                      <input type="number" value={formData.gaba} onChange={(e)=>setFormData({...formData, gaba: Number(e.target.value)})} className="w-full bg-[#F2F0EB] border-none rounded-xl text-center font-bold py-3" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-2">檸檬酸鈣</label>
                      <input type="number" value={formData.calcium} onChange={(e)=>setFormData({...formData, calcium: Number(e.target.value)})} className="w-full bg-[#F2F0EB] border-none rounded-xl text-center font-bold py-3" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. 睡眠紀錄 - 0.1微調 */}
            <section className="bg-white rounded-[2rem] p-8 shadow-sm border border-white/20">
              <div className="flex items-center justify-between mb-8 border-b border-slate-50 pb-4">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 opacity-40" />
                  <h2 className="text-sm font-bold uppercase tracking-widest opacity-60">睡眠時間 (.1 單位)</h2>
                </div>
                <div className="text-2xl font-bold text-[#8E9775]">{formData.sleepHours.toFixed(1)} <span className="text-xs opacity-40">H</span></div>
              </div>
              
              <div className="flex items-center gap-4 mb-8">
                <button onClick={() => adjustValue('sleepHours', -1)} className="p-4 bg-[#F2F0EB] rounded-2xl hover:bg-[#E9E7E0] flex-1 flex justify-center border-b-4 border-slate-200">-1.0</button>
                <button onClick={() => adjustValue('sleepHours', -0.1)} className="p-4 bg-[#F2F0EB] rounded-2xl hover:bg-[#E9E7E0] flex-1 flex justify-center border-b-4 border-slate-200">-0.1</button>
                <button onClick={() => adjustValue('sleepHours', 0.1)} className="p-4 bg-[#F2F0EB] rounded-2xl hover:bg-[#E9E7E0] flex-1 flex justify-center border-b-4 border-slate-200">+0.1</button>
                <button onClick={() => adjustValue('sleepHours', 1)} className="p-4 bg-[#F2F0EB] rounded-2xl hover:bg-[#E9E7E0] flex-1 flex justify-center border-b-4 border-slate-200">+1.0</button>
              </div>

              <textarea 
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="紀錄當下的小想法、環境感知的變化..."
                className="w-full bg-[#F2F0EB] border-none rounded-2xl h-32 p-4 text-sm focus:ring-1 focus:ring-[#8E9775] placeholder:opacity-30"
              ></textarea>
            </section>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-5 rounded-[2rem] text-white font-bold text-lg shadow-xl transition-all disabled:opacity-50"
              style={{backgroundColor: colors.sage, boxShadow: `0 10px 30px -10px ${colors.sage}88`}}
            >
              {isSaving ? '處理中...' : '儲存今日觀察資料'}
            </button>
            {saveStatus && <p className="text-center text-xs font-bold uppercase tracking-widest opacity-40">{saveStatus}</p>}
          </div>

          {/* 右側趨勢 */}
          <div className="space-y-8">
            <section className="bg-white rounded-[2rem] p-6 shadow-sm border border-white/20">
              <h3 className="text-xs font-bold uppercase tracking-widest opacity-40 mb-6 flex items-center gap-2">
                <Activity size={14} /> 近 7 日狀態趨勢
              </h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2F0EB" />
                    <XAxis dataKey="date" stroke="#6B705C" fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 2]} hide />
                    <Tooltip contentStyle={{borderRadius: '16px', border: 'none', backgroundColor: '#FFF'}} />
                    <Line type="monotone" dataKey="情緒" stroke={colors.warn} strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="思維" stroke={colors.blue} strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex gap-4 mt-4 justify-center">
                <div className="flex items-center gap-1 text-[10px]"><span className="w-2 h-2 rounded-full" style={{backgroundColor: colors.warn}}></span> 情緒張力</div>
                <div className="flex items-center gap-1 text-[10px]"><span className="w-2 h-2 rounded-full" style={{backgroundColor: colors.blue}}></span> 思考速度</div>
              </div>
            </section>

            <section className="bg-[#8E9775] rounded-[2rem] p-6 text-white/90 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Info size={16} />
                <h3 className="text-xs font-bold uppercase tracking-widest">醫囑與感知觀察</h3>
              </div>
              <p className="text-xs leading-relaxed opacity-80">
                目前的感知變少，可能是大腦在適應極低藥量時的自我防禦。只要睡眠維持規律，不出現 2 分的「異常清醒」，我們就繼續維持。
              </p>
            </section>
          </div>

        </div>

        <footer className="mt-20 mb-10 text-center space-y-4">
          <div className="h-px bg-slate-200 w-1/4 mx-auto opacity-20"></div>
          <p className="text-[10px] uppercase tracking-[0.2em] opacity-30">Mental Health Harmony &copy; 2024</p>
        </footer>

      </div>
    </div>
  );
};

export default App;
