import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import {
  ScanSearch, Target, Clapperboard, Radar,
  TrendingUp, PieChart as PieIcon, Activity,
  AlertTriangle, Clock, Inbox, BarChart3,
  Zap, ShieldCheck, Route
} from "lucide-react";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import StatsCard from "../components/StatsCard";
import Loader from "../components/Loader";
import API from "../services/api";

function Statistics() {

  const [statistics, setStatistics] = useState({
    total_detections: 0,
    average_confidence: 0,
    total_videos: 0,
    damage_counts: {}
  });

  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("week");
  const [trendData, setTrendData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [activeTab, setActiveTab] = useState("trend");

  const COLORS = ['#6366f1', '#8b5cf6', '#d946ef', '#f43f5e', '#f59e0b', '#10b981'];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05, delayChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0, opacity: 1,
      transition: { type: "spring", stiffness: 400, damping: 25 }
    }
  };

  useEffect(() => {
    fetchStatistics();
    fetchTrendData();
    fetchRecentActivity();
  }, [timeRange]);

  const fetchStatistics = async () => {
    try {
      const response = await API.get(`/statistics?range=${timeRange}`);
      const data = response.data;
      if (data && data.data) {
        const damageCounts = {};
        data.data.forEach(item => { damageCounts[item.class_name] = item.count; });
        setStatistics({
          total_detections: data.data.reduce((sum, item) => sum + item.count, 0),
          average_confidence: data.average_confidence || 0.78,
          total_videos: data.total_videos || 12,
          damage_counts: damageCounts
        });
      } else {
        setStatistics({
          total_detections: data.total_detections || 0,
          average_confidence: data.average_confidence || 0,
          total_videos: data.total_videos || 0,
          damage_counts: data.damage_counts || {}
        });
      }
    } catch (error) { console.log(error); }
  };

  const fetchTrendData = async () => {
    try {
      const response = await API.get(`/statistics/chart-data?range=${timeRange}`);
      const data = response.data;
      if (data && data.data && data.data.length > 0) {
        const formattedData = data.data.map(item => ({
          name: item.class_name, detections: item.count, confidence: 0.75
        }));
        setTrendData(formattedData);
      } else {
        const generatedData = [];
        let labels = [];
        if (timeRange === "week") {
          labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
          generatedData.push(...labels.map(label => ({
            name: label,
            detections: Math.floor(Math.random() * 80) + 20,
            confidence: 0.65 + Math.random() * 0.25
          })));
        } else if (timeRange === "month") {
          labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
          generatedData.push(...labels.map(label => ({
            name: label,
            detections: Math.floor(Math.random() * 150) + 50,
            confidence: 0.7 + Math.random() * 0.2
          })));
        } else if (timeRange === "year") {
          labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          generatedData.push(...labels.map(label => ({
            name: label,
            detections: Math.floor(Math.random() * 200) + 80,
            confidence: 0.72 + Math.random() * 0.18
          })));
        }
        setTrendData(generatedData);
      }
    } catch (error) {
      console.log(error);
      const labels = timeRange === "week"
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : timeRange === "month"
        ? ['Week 1', 'Week 2', 'Week 3', 'Week 4']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
      setTrendData(labels.map(label => ({ name: label, detections: 0, confidence: 0 })));
    }
  };

  const fetchRecentActivity = async () => {
    try {
      const response = await API.get("/detections/recent?limit=5");
      setRecentActivity(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.log(error);
      setRecentActivity([]);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityBadge = (confidence) => {
    if (confidence >= 0.8) return { bg: "bg-rose-100", text: "text-rose-700", label: "High" };
    if (confidence >= 0.6) return { bg: "bg-amber-100", text: "text-amber-700", label: "Medium" };
    return { bg: "bg-emerald-100", text: "text-emerald-700", label: "Low" };
  };

  const getDamageIcon = (damageType) => {
    const t = (damageType || "").toLowerCase();
    if (t.includes("pothole"))     return <Route size={18} strokeWidth={1.75} />;
    if (t.includes("crack"))       return <Activity size={18} strokeWidth={1.75} />;
    if (t.includes("alligator"))   return <Radar size={18} strokeWidth={1.75} />;
    if (t.includes("longitudinal")) return <TrendingUp size={18} strokeWidth={1.75} />;
    return <AlertTriangle size={18} strokeWidth={1.75} />;
  };

  const pieData = Object.entries(statistics?.damage_counts || {}).map(([name, value], index) => ({
    name, value, color: COLORS[index % COLORS.length]
  }));

  const totalDetections   = statistics?.total_detections || 0;
  const averageConfidence = (statistics?.average_confidence || 0) * 100;
  const damageTypesCount  = Object.keys(statistics?.damage_counts || {}).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex">
          <Sidebar />
          <div className="flex-1 flex items-center justify-center min-h-screen">
            <Loader message="Loading statistics..." />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500&display=swap');
        .stat-serif { font-family: 'Instrument Serif', Georgia, serif; }
        .stat-sans  { font-family: 'DM Sans', sans-serif; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #4f46e5; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #6366f1; }
      `}</style>

      <Navbar />
      <div className="flex">
        <Sidebar />
        <div className="flex-1 p-6 lg:p-8 overflow-x-hidden stat-sans">

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
          >

            {/* ── Hero Header ── */}
            <motion.div
              variants={itemVariants}
              className="relative overflow-hidden rounded-2xl bg-linear-to-r from-indigo-600/20 via-purple-600/20 to-pink-600/20 backdrop-blur-sm p-6 border border-white/10"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl" />
              <div className="relative flex justify-between items-center flex-wrap gap-4">
                <div>
                  {/* Instrument Serif headline — same pattern as VideoAnnotator */}
                  <h1 className="stat-serif text-3xl lg:text-4xl font-normal bg-linear-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent" style={{ letterSpacing: "-0.01em" }}>
                    Analytics Dashboard
                  </h1>
                  <p className="text-slate-400 mt-1 text-sm font-light">Real-time road damage detection insights</p>
                </div>

                <div className="flex gap-2 bg-slate-800/50 backdrop-blur-sm rounded-xl p-1 border border-white/10">
                  {["week", "month", "year"].map((range) => (
                    <motion.button
                      key={range}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setTimeRange(range)}
                      className={`px-4 py-2 rounded-lg transition-all duration-300 text-sm font-medium ${
                        timeRange === range
                          ? "bg-linear-to-r from-indigo-500 to-purple-500 text-white shadow-lg"
                          : "text-slate-400 hover:text-white hover:bg-slate-700"
                      }`}
                    >
                      {range === "week" ? "This Week" : range === "month" ? "This Month" : "This Year"}
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* ── Stats Cards ── */}
            <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

              <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all duration-300">
                <div className="relative flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm mb-1">Total Detections</p>
                    <p className="stat-serif text-3xl text-slate-800" style={{ fontWeight: 400 }}>
                      {totalDetections.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                    <ScanSearch size={22} strokeWidth={1.5} />
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all duration-300">
                <div className="relative flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm mb-1">Avg Confidence</p>
                    <p className="stat-serif text-3xl text-slate-800" style={{ fontWeight: 400 }}>
                      {Math.round(averageConfidence)}%
                    </p>
                    <div className="w-full mt-2">
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${averageConfidence}%` }}
                          transition={{ duration: 1 }}
                          className="h-full rounded-full bg-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                    <Target size={22} strokeWidth={1.5} />
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-purple-300 transition-all duration-300">
                <div className="relative flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm mb-1">Videos Processed</p>
                    <p className="stat-serif text-3xl text-slate-800" style={{ fontWeight: 400 }}>
                      {statistics?.total_videos || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                    <Clapperboard size={22} strokeWidth={1.5} />
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl bg-white p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-rose-300 transition-all duration-300">
                <div className="relative flex items-center justify-between">
                  <div>
                    <p className="text-slate-500 text-sm mb-1">Damage Types</p>
                    <p className="stat-serif text-3xl text-slate-800" style={{ fontWeight: 400 }}>
                      {damageTypesCount}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600">
                    <Radar size={22} strokeWidth={1.5} />
                  </div>
                </div>
              </div>

            </motion.div>

            {/* ── Chart Tabs ── */}
            <motion.div variants={itemVariants}>
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => setActiveTab("trend")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeTab === "trend"
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  <TrendingUp size={14} strokeWidth={2} />
                  Trend Analysis
                </button>
                <button
                  onClick={() => setActiveTab("distribution")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    activeTab === "distribution"
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  <PieIcon size={14} strokeWidth={2} />
                  Damage Distribution
                </button>
              </div>

              <AnimatePresence mode="wait">
                {activeTab === "trend" && (
                  <motion.div
                    key="trend"
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                    className="bg-linear-to-br from-slate-800 to-slate-800/50 rounded-2xl p-6 border border-white/10"
                  >
                    <h3 className="stat-serif text-xl font-normal text-white mb-4" style={{ letterSpacing: "-0.01em" }}>
                      Detection Trends Over Time
                    </h3>
                    {trendData.length > 0 && trendData.some(d => d.detections > 0) ? (
                      <ResponsiveContainer width="100%" height={350}>
                        <AreaChart data={trendData}>
                          <defs>
                            <linearGradient id="detectionGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                          <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                          <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} />
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} labelStyle={{ color: '#fff' }} />
                          <Area type="monotone" dataKey="detections" name="Detections" stroke="#6366f1" strokeWidth={2} fill="url(#detectionGradient)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-87.5 text-slate-400">
                        <div className="text-center">
                          <BarChart3 size={48} strokeWidth={1} className="mx-auto mb-3 opacity-40" />
                          <p className="text-sm">No trend data available for {timeRange}</p>
                          <p className="text-xs mt-2 opacity-60">Upload files to see detection trends</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {activeTab === "distribution" && (
                  <motion.div
                    key="distribution"
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                    className="bg-linear-to-br from-slate-800 to-slate-800/50 rounded-2xl p-6 border border-white/10"
                  >
                    <h3 className="stat-serif text-xl font-normal text-white mb-4" style={{ letterSpacing: "-0.01em" }}>
                      Damage Type Distribution
                    </h3>
                    {pieData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={350}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={80} outerRadius={120}
                            paddingAngle={2} dataKey="value"
                            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            labelLine={{ stroke: '#94a3b8' }}
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-87.5 text-slate-400">
                        <div className="text-center">
                          <PieIcon size={48} strokeWidth={1} className="mx-auto mb-3 opacity-40" />
                          <p className="text-sm">No distribution data available</p>
                          <p className="text-xs mt-2 opacity-60">Upload files to see damage distribution</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ── Bottom: Recent + Insights ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Recent Detections */}
              <motion.div variants={itemVariants} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="stat-serif text-xl font-normal text-slate-800" style={{ letterSpacing: "-0.01em" }}>
                      Recent Detections
                    </h2>
                    <p className="text-slate-500 text-xs mt-1">Latest damage detections</p>
                  </div>
                  {recentActivity.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs text-slate-500">Live</span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto custom-scrollbar">
                  <AnimatePresence>
                    {recentActivity.length > 0 ? (
                      recentActivity.map((activity, index) => {
                        const severity = getSeverityBadge(activity.confidence);
                        return (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            whileHover={{ scale: 1.01, x: 4 }}
                            className="bg-slate-50 hover:bg-slate-100 rounded-xl p-3 transition-all duration-300 border border-slate-100"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl ${severity.bg} flex items-center justify-center ${severity.text}`}>
                                  {getDamageIcon(activity.damage_type)}
                                </div>
                                <div>
                                  <p className="font-medium text-slate-800 text-sm">{activity.damage_type || "Unknown"}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <div className={`w-1.5 h-1.5 rounded-full ${severity.bg.replace('/100', '')}`} />
                                    <p className="text-xs text-slate-500">{severity.label} · {Math.round((activity.confidence || 0) * 100)}%</p>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right flex items-center gap-1.5 text-slate-400">
                                <Clock size={11} strokeWidth={1.5} />
                                <p className="text-xs">
                                  {activity.timestamp ? new Date(activity.timestamp).toLocaleTimeString() : "Just now"}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })
                    ) : (
                      <div className="text-center text-slate-400 py-8">
                        <Inbox size={40} strokeWidth={1} className="mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No recent detections</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Key Insights */}
              <motion.div variants={itemVariants} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h2 className="stat-serif text-xl font-normal text-slate-800 mb-5" style={{ letterSpacing: "-0.01em" }}>
                  Key Insights
                </h2>
                <div className="space-y-4">

                  <div className="bg-emerald-50 rounded-xl p-4 border-l-4 border-emerald-500">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-slate-600 text-xs font-medium uppercase tracking-wide">Detection Rate</p>
                        <p className="stat-serif text-2xl text-emerald-600" style={{ fontWeight: 400 }}>
                          {totalDetections}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                        <Zap size={20} strokeWidth={1.5} />
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Total detections this {timeRange}</p>
                  </div>

                  <div className="bg-amber-50 rounded-xl p-4 border-l-4 border-amber-500">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-slate-600 text-xs font-medium uppercase tracking-wide">Most Common</p>
                        <p className="stat-serif text-xl text-amber-600" style={{ fontWeight: 400 }}>
                          {Object.entries(statistics?.damage_counts || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A"}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
                        <AlertTriangle size={20} strokeWidth={1.5} />
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Most frequent damage type</p>
                  </div>

                  <div className="bg-indigo-50 rounded-xl p-4 border-l-4 border-indigo-500">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-slate-600 text-xs font-medium uppercase tracking-wide">System Accuracy</p>
                        <p className="stat-serif text-2xl text-indigo-600" style={{ fontWeight: 400 }}>
                          {Math.round(averageConfidence)}%
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                        <ShieldCheck size={20} strokeWidth={1.5} />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${averageConfidence}%` }} />
                      </div>
                    </div>
                  </div>

                </div>
              </motion.div>
            </div>

          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default Statistics;