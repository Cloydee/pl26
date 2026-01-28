
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { INITIAL_DATA, SPORTS_LIST, GOOGLE_SHEET_CONFIG } from './constants';
import { Delegation, SortField, SportData } from './types';
import Podium from './components/Podium';
import MedalTable from './components/MedalTable';
import AdminUpdatePanel from './components/AdminUpdatePanel';
import TopThreeLeaderboard from './components/TopThreeLeaderboard';
import BySportSection from './components/BySportSection';

type DashboardCategory = 'Overall' | 'Elementary' | 'Secondary';

const App: React.FC = () => {
  const [data, setData] = useState<Delegation[]>(INITIAL_DATA);
  const [sportData, setSportData] = useState<SportData>({});
  // Initialize sports list sorted alphabetically
  const [sports, setSports] = useState<string[]>([...SPORTS_LIST].sort((a, b) => a.localeCompare(b)));
  const [selectedSportCategory, setSelectedSportCategory] = useState<'Elementary' | 'Secondary'>('Elementary');
  const [selectedSport, setSelectedSport] = useState<string>(SPORTS_LIST[0]);
  const [dashboardCategory, setDashboardCategory] = useState<DashboardCategory>('Overall');
  const [adminActiveCategory, setAdminActiveCategory] = useState<'Elementary' | 'Secondary'>('Elementary');
  const [sortField, setSortField] = useState<SortField>('gold');
  const [lastUpdated, setLastUpdated] = useState<string>(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const [currentDate, setCurrentDate] = useState<string>(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }));
  const [updatedIds, setUpdatedIds] = useState<Set<string>>(new Set());
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const syncFromSheets = async () => {
    if (!GOOGLE_SHEET_CONFIG.enabled || isDirty || isSaving) return;
    
    setIsSyncing(true);
    try {
      const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_CONFIG.sheetId}/gviz/tq?tqx=out:csv&cachebust=${Date.now()}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Cloud connection failed.");
      
      const csvText = await response.text();
      const rows = csvText.split('\n').map(row => 
        row.split(',').map(cell => cell.replace(/^"(.*)"$/, '$1').trim())
      );

      const dataRows = rows.slice(1);
      const newData = data.map(district => {
        const row = dataRows.find(r => r[0]?.toUpperCase() === district.name.toUpperCase());
        if (row) {
          const eg = parseInt(row[1]) || 0;
          const es = parseInt(row[2]) || 0;
          const eb = parseInt(row[3]) || 0;
          const sg = parseInt(row[4]) || 0;
          const ss = parseInt(row[5]) || 0;
          const sb = parseInt(row[6]) || 0;

          return {
            ...district,
            elementary: { gold: eg, silver: es, bronze: eb, total: eg + es + eb },
            secondary: { gold: sg, silver: ss, bronze: sb, total: sg + ss + sb },
            gold: eg + sg,
            silver: es + ss,
            bronze: eb + sb,
            total: (eg + es + eb) + (sg + ss + sb)
          };
        }
        return district;
      });

      setData(newData);
      setSyncError(null);
      setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err: any) {
      setSyncError(err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const pushToSheets = async () => {
    if (!GOOGLE_SHEET_CONFIG.scriptUrl) {
      alert("Please add your Apps Script URL to constants.tsx to enable cloud saving.");
      return;
    }

    setIsSaving(true);
    try {
      await fetch(GOOGLE_SHEET_CONFIG.scriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      setIsDirty(false);
      setSyncError(null);
      alert("Tally successfully pushed to Cloud!");
    } catch (err: any) {
      setSyncError("Save failed: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    syncFromSheets();
    const timer = setInterval(syncFromSheets, GOOGLE_SHEET_CONFIG.refreshInterval);
    return () => clearInterval(timer);
  }, [isDirty, isSaving]);

  const displayData = useMemo(() => {
    return data.map(d => {
      if (dashboardCategory === 'Elementary') {
        return { ...d, gold: d.elementary.gold, silver: d.elementary.silver, bronze: d.elementary.bronze, total: d.elementary.total };
      } else if (dashboardCategory === 'Secondary') {
        return { ...d, gold: d.secondary.gold, silver: d.secondary.silver, bronze: d.secondary.bronze, total: d.secondary.total };
      }
      return d;
    });
  }, [data, dashboardCategory]);

  const sortedData = useMemo(() => {
    return [...displayData].sort((a, b) => {
      if (sortField === 'name') return a.name.localeCompare(b.name);
      if (a[sortField] === b[sortField]) return b.gold - a.gold;
      return (b[sortField] as number) - (a[sortField] as number);
    });
  }, [displayData, sortField]);

  const performanceSortedData = useMemo(() => {
    return [...displayData].sort((a, b) => {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      return a.name.localeCompare(b.name);
    });
  }, [displayData]);

  const topThree = performanceSortedData.slice(0, 3);
  const hasMedals = displayData.some(d => d.total > 0);

  const handleUpdateMedalTable = (id: string, type: 'gold' | 'silver' | 'bronze', value: number) => {
    setIsDirty(true);
    setData(prev => prev.map(d => {
      if (d.id === id) {
        const district = { ...d };
        const cat = dashboardCategory === 'Secondary' ? 'secondary' : 'elementary';
        district[cat][type] = value;
        district[cat].total = district[cat].gold + district[cat].silver + district[cat].bronze;
        
        district.gold = district.elementary.gold + district.secondary.gold;
        district.silver = district.elementary.silver + district.secondary.silver;
        district.bronze = district.elementary.bronze + district.secondary.bronze;
        district.total = district.gold + district.silver + district.bronze;
        return district;
      }
      return d;
    }));
  };

  const handleUpdateSportMedal = (sport: string, category: string, districtId: string, type: 'gold' | 'silver' | 'bronze', value: number) => {
    setIsDirty(true);
    const key = `${category}-${sport}`;
    setSportData(prev => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        [districtId]: {
          ...(prev[key]?.[districtId] || { gold: 0, silver: 0, bronze: 0 }),
          [type]: value
        }
      }
    }));

    setData(prev => prev.map(d => {
      if (d.id === districtId) {
        const district = { ...d };
        const catKey = category === 'Secondary' ? 'secondary' : 'elementary';
        district[catKey][type] = value; 
        district[catKey].total = district[catKey].gold + district[catKey].silver + district[catKey].bronze;
        district.gold = district.elementary.gold + district.secondary.gold;
        district.silver = district.elementary.silver + district.secondary.silver;
        district.bronze = district.elementary.bronze + district.secondary.bronze;
        district.total = district.gold + district.silver + district.bronze;
        return district;
      }
      return d;
    }));
  };

  const toggleAdmin = () => isAdmin ? setIsAdmin(false) : setShowPinModal(true);

  // Synchronize division focus when dominant buttons are used
  const handleDivisionChange = (cat: 'Elementary' | 'Secondary') => {
    setAdminActiveCategory(cat);
    setDashboardCategory(cat); // Sync public view category
    setSelectedSportCategory(cat); // Sync sport section category
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
      <header className="bg-[#0f172a] text-white pt-6 pb-24 px-4 md:px-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-500 via-transparent to-transparent"></div>
        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex justify-center mb-8">
            <img src="https://i.imgur.com/7KUe8RN.png" alt="Banner" className="h-24 md:h-32 object-contain" />
          </motion.div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-[#fbbf24] text-slate-900 text-[10px] font-black px-2 py-0.5 rounded uppercase">Island Born of Fire</span>
                <span className="text-blue-400 text-[10px] font-bold uppercase tracking-widest">Province of Camiguin</span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-7xl font-black font-bebas tracking-wider leading-none">
                <span className="text-blue-500">PALARONG</span> <span className="text-red-600">PANLALAWIGAN</span> 2026
              </h1>
              <p className="text-yellow-400 text-sm md:text-base font-bold italic tracking-tight">"Mag Indigan, Magkakaibigan: The Camiguin Way of Play"</p>
              <p className="text-slate-400 text-[9px] font-black uppercase tracking-[0.3em] mt-1">Powered by: Cloydeegitals</p>
            </motion.div>

            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-slate-800/80 backdrop-blur-xl border border-white/10 p-5 rounded-2xl shadow-2xl shrink-0 min-w-[240px]">
              <div className="flex items-center justify-between gap-4 mb-3">
                 <div className="flex items-center gap-2">
                    <span className={`flex h-2 w-2 relative ${isSyncing || isSaving ? 'animate-spin' : ''}`}>
                      <span className={`relative inline-flex rounded-full h-2 w-2 ${isDirty ? 'bg-orange-500' : 'bg-blue-500'} ${isSyncing || isSaving ? '' : 'animate-pulse'}`}></span>
                    </span>
                    <span className="text-[10px] font-black tracking-widest uppercase text-slate-300">
                      {isSaving ? 'Saving...' : isDirty ? 'Unsaved Changes' : isSyncing ? 'Syncing...' : 'Live'}
                    </span>
                 </div>
                 <div className="text-right">
                    <p className="text-[8px] font-mono text-slate-400 uppercase leading-none mb-0.5">{currentDate}</p>
                    <p className="text-[9px] font-mono text-slate-500 uppercase leading-none">{lastUpdated}</p>
                 </div>
              </div>
              <div className="flex items-center justify-between border-t border-white/5 pt-3">
                 <div>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Medals Count</p>
                    <p className="text-2xl font-black font-mono leading-none mt-1">
                      {data.reduce((acc, curr) => acc + curr.total, 0)}
                    </p>
                 </div>
                 {isDirty && (
                   <button onClick={pushToSheets} disabled={isSaving} className="bg-blue-600 hover:bg-blue-500 text-white text-[9px] font-black uppercase px-3 py-2 rounded-lg transition-all shadow-lg animate-bounce">
                     {isSaving ? 'Saving...' : 'Push to Cloud'}
                   </button>
                 )}
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 md:px-8 -mt-16 mb-12 w-full relative z-20">
        <div className="space-y-8 min-w-0">
          
          <AnimatePresence>
            {isAdmin && (
              <motion.section initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="bg-[#0f172a] text-white rounded-3xl p-6 shadow-2xl border border-blue-500/30 overflow-hidden">
                <div className="flex flex-col gap-8">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-2xl shadow-xl shadow-blue-900/40">⚙️</div>
                      <div>
                        <h3 className="text-xl font-black uppercase tracking-widest font-bebas leading-none mb-1">Update Facility</h3>
                        <p className={`text-[10px] font-black uppercase tracking-widest ${isDirty ? 'text-orange-400 animate-pulse' : 'text-blue-400'}`}>
                          {isDirty ? '● Unsaved Changes Local Only' : '● System Online & Ready'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                       {isDirty && (
                         <button onClick={pushToSheets} disabled={isSaving} className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all shadow-lg shadow-blue-500/20 active:scale-95">
                           {isSaving ? 'Syncing...' : 'Push to Cloud'}
                         </button>
                       )}
                       <button onClick={toggleAdmin} className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all border border-red-500/20">Logout</button>
                    </div>
                  </div>

                  {/* DOMINANT MANAGEMENT BUTTONS */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button 
                      onClick={() => handleDivisionChange('Elementary')}
                      className={`relative flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all group ${adminActiveCategory === 'Elementary' ? 'bg-blue-600 border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.4)]' : 'bg-slate-800/40 border-white/10 opacity-60 hover:opacity-100 hover:border-white/20'}`}
                    >
                      <div className="text-center">
                        <p className={`text-[10px] font-black uppercase tracking-[0.2em] mb-1 ${adminActiveCategory === 'Elementary' ? 'text-blue-100' : 'text-slate-400'}`}>Management Mode</p>
                        <h4 className="text-2xl font-black uppercase font-bebas tracking-widest">Elementary Division</h4>
                      </div>
                    </button>

                    <button 
                      onClick={() => handleDivisionChange('Secondary')}
                      className={`relative flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all group ${adminActiveCategory === 'Secondary' ? 'bg-blue-600 border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.4)]' : 'bg-slate-800/40 border-white/10 opacity-60 hover:opacity-100 hover:border-white/20'}`}
                    >
                      <div className="text-center">
                        <p className={`text-[10px] font-black uppercase tracking-[0.2em] mb-1 ${adminActiveCategory === 'Secondary' ? 'text-blue-100' : 'text-slate-400'}`}>Management Mode</p>
                        <h4 className="text-2xl font-black uppercase font-bebas tracking-widest">Secondary Division</h4>
                      </div>
                    </button>
                  </div>

                  <AdminUpdatePanel 
                    category={adminActiveCategory}
                    sports={sports}
                    selectedSport={selectedSport}
                    onSelectSport={setSelectedSport}
                    districts={data}
                    sportData={sportData}
                    onUpdate={handleUpdateSportMedal}
                    onAddSport={(name) => {
                      setSports(prev => {
                        const updated = [...prev, name];
                        return updated.sort((a, b) => a.localeCompare(b));
                      });
                      setSelectedSport(name); // Display new event in all menus
                    }}
                  />
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          <motion.section key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 max-w-fit mx-auto md:mx-0">
                {(['Overall', 'Elementary', 'Secondary'] as DashboardCategory[]).map((cat) => (
                  <button key={cat} onClick={() => { setDashboardCategory(cat); }} className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${dashboardCategory === cat ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>{cat}</button>
                ))}
              </div>

              {hasMedals && (
                <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 bg-slate-50 border-b border-slate-100"><h2 className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Top {dashboardCategory} Districts</h2></div>
                  <Podium topThree={topThree} />
                </div>
              )}

              <div className="space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-1">
                    <h2 className="text-xl font-black text-slate-800 uppercase font-bebas tracking-widest">{dashboardCategory} Medal Standings</h2>
                    {!isAdmin && <button onClick={toggleAdmin} className="bg-white text-slate-600 border border-slate-200 px-4 py-1.5 rounded-xl text-[10px] font-black transition-all shadow-sm">⚙️ Login to Sync</button>}
                </div>
                <MedalTable data={sortedData} sortField={sortField} onSort={setSortField} updatedIds={updatedIds} isAdmin={isAdmin} onUpdateMedal={handleUpdateMedalTable} />
              </div>

              <BySportSection 
                sports={sports}
                districts={data}
                sportData={sportData}
                selectedSport={selectedSport}
                selectedCategory={selectedSportCategory}
                onSelectSport={setSelectedSport}
                onSelectCategory={setSelectedSportCategory}
                isAdmin={isAdmin}
                onUpdateSportMedal={handleUpdateSportMedal}
              />

              <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between mb-8 border-b border-slate-50 pb-4"><h2 className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Performance Visualization</h2></div>
                {hasMedals ? <TopThreeLeaderboard topThree={topThree} category={dashboardCategory} /> : <div className="py-12 text-center text-slate-400 text-[10px] font-black uppercase">Waiting for cloud update...</div>}
              </section>
          </motion.section>
        </div>
      </main>

      <AnimatePresence>
        {showPinModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowPinModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm" onClick={e => e.stopPropagation()}>
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl shadow-inner">🔑</div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-widest">Admin Access</h3>
              </div>
              <form onSubmit={(e) => {
                e.preventDefault();
                if (["2662", "9100", "1212"].includes(pinInput)) { setIsAdmin(true); setShowPinModal(false); setPinInput(''); setPinError(false); }
                else { setPinError(true); setPinInput(''); setTimeout(() => setPinError(false), 2000); }
              }} className="space-y-4">
                <input type="password" value={pinInput} onChange={(e) => setPinInput(e.target.value)} placeholder="••••" className={`w-full text-center text-3xl font-black tracking-[1em] py-4 rounded-2xl border-2 transition-all outline-none ${pinError ? 'border-red-500 bg-red-50' : 'border-slate-100 bg-slate-50 focus:border-blue-500'}`} maxLength={4} />
                <button type="submit" className="w-full py-3 rounded-xl bg-blue-600 text-white text-[11px] font-black uppercase shadow-lg shadow-blue-500/20">Verify Access</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-auto bg-slate-900 text-slate-500 py-12 px-4 text-center border-t border-white/5">
        <div className="max-w-6xl mx-auto space-y-6">
          <img src="https://i.imgur.com/7KUe8RN.png" className="h-16 opacity-60 mx-auto" alt="Seal" />
          <p className="text-white text-xs font-black uppercase tracking-[0.2em]">Mag Indigan, Magkakaibigan: The Camiguin Way of Play</p>
          <p className="text-[8px] font-bold opacity-30 uppercase tracking-widest">© 2026 DepEd Camiguin</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
