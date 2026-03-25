import React, { useState, useEffect, useMemo } from "react";
import { GoogleGenAI } from "@google/genai";
import { 
  Search, 
  Users, 
  Eye, 
  Video, 
  TrendingUp, 
  Calendar, 
  ExternalLink,
  Youtube,
  BarChart3,
  Loader2,
  AlertCircle,
  ChevronRight,
  Play,
  Clock,
  ThumbsUp,
  MessageSquare
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ChannelData {
  id: string;
  title: string;
  description: string;
  customUrl: string;
  publishedAt: string;
  thumbnails: any;
  statistics: {
    viewCount: string;
    subscriberCount: string;
    hiddenSubscriberCount: boolean;
    videoCount: string;
  };
  branding: any;
}

interface VideoData {
  id: string;
  title: string;
  publishedAt: string;
  thumbnails: any;
  statistics: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
  duration: string;
}

interface DashboardData {
  channel: ChannelData;
  recentVideos: VideoData[];
}

const formatNumber = (num: string | number) => {
  const n = typeof num === "string" ? parseInt(num, 10) : num;
  if (isNaN(n)) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const parseDuration = (duration: string) => {
  const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
  if (!match) return "0:00";
  const hours = (parseInt(match[1]) || 0);
  const minutes = (parseInt(match[2]) || 0);
  const seconds = (parseInt(match[3]) || 0);
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

export default function App() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [insight, setInsight] = useState<string | null>(null);

  const generateInsights = async () => {
    if (!data) return;
    setInsightLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze this YouTube channel data and provide 3-4 actionable insights for growth.
        Channel: ${data.channel.title}
        Subscribers: ${data.channel.statistics.subscriberCount}
        Total Views: ${data.channel.statistics.viewCount}
        Total Videos: ${data.channel.statistics.videoCount}
        Recent Videos Stats: ${JSON.stringify(data.recentVideos.map(v => ({ title: v.title, views: v.statistics.viewCount, likes: v.statistics.likeCount })))}
        `,
      });
      setInsight(response.text || "No insights generated.");
    } catch (err: any) {
      console.error("Gemini Error:", err);
      setInsight("Failed to generate AI insights. Please check your Gemini API key.");
    } finally {
      setInsightLoading(false);
    }
  };

  const fetchChannelData = async (identifier: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/youtube/channel?identifier=${encodeURIComponent(identifier)}`);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to fetch channel data");
      }
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      fetchChannelData(input.trim());
    }
  };

  const chartData = useMemo(() => {
    if (!data) return [];
    return [...data.recentVideos].reverse().map(v => ({
      name: v.title.length > 20 ? v.title.substring(0, 20) + "..." : v.title,
      views: parseInt(v.statistics.viewCount, 10),
      likes: parseInt(v.statistics.likeCount, 10),
      comments: parseInt(v.statistics.commentCount, 10),
    }));
  }, [data]);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-red-100 selection:text-red-600">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-200">
              <Youtube className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">TubePulse</h1>
          </div>
          
          <form onSubmit={handleSubmit} className="flex-1 max-w-md mx-8">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 w-4 h-4 group-focus-within:text-red-500 transition-colors" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste channel link or ID..."
                className="w-full pl-10 pr-4 py-2 bg-neutral-100 border-transparent focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 rounded-full text-sm transition-all outline-none"
              />
              {loading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 w-4 h-4 animate-spin" />
              )}
            </div>
          </form>

          <div className="hidden sm:flex items-center gap-4">
            <button className="text-sm font-medium text-neutral-500 hover:text-neutral-900 transition-colors">Documentation</button>
            <button className="bg-neutral-900 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-neutral-800 transition-colors">Sign In</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {!data && !loading && !error && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center py-24 text-center"
            >
              <div className="w-24 h-24 bg-red-50 rounded-3xl flex items-center justify-center mb-8">
                <BarChart3 className="text-red-600 w-12 h-12" />
              </div>
              <h2 className="text-4xl font-black mb-4 tracking-tight">Visualize Your Growth</h2>
              <p className="text-neutral-500 max-w-md text-lg mb-12">
                Get deep insights into any YouTube channel. Just paste the link above to start analyzing.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-3xl">
                {[
                  { icon: Users, label: "Subscriber Trends", color: "bg-blue-50 text-blue-600" },
                  { icon: Eye, label: "View Analytics", color: "bg-purple-50 text-purple-600" },
                  { icon: TrendingUp, label: "Performance Metrics", color: "bg-green-50 text-green-600" }
                ].map((item, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-4", item.color)}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <p className="font-semibold">{item.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {error && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-red-50 border border-red-100 p-6 rounded-2xl flex items-center gap-4 text-red-700"
            >
              <AlertCircle className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-bold">Something went wrong</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </motion.div>
          )}

          {data && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              {/* Channel Profile Header */}
              <section className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-sm flex flex-col md:flex-row gap-8 items-center md:items-start">
                <div className="relative">
                  <img 
                    src={data.channel.thumbnails?.high?.url || data.channel.thumbnails?.default?.url} 
                    alt={data.channel.title}
                    className="w-32 h-32 rounded-full border-4 border-white shadow-xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute -bottom-2 -right-2 bg-red-600 text-white p-2 rounded-full shadow-lg">
                    <Youtube className="w-4 h-4" />
                  </div>
                </div>
                
                <div className="flex-1 text-center md:text-left">
                  <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                    <h2 className="text-3xl font-black tracking-tight">{data.channel.title}</h2>
                    <div className="flex items-center justify-center gap-2">
                      <span className="bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                        {data.channel.customUrl || `@${data.channel.id}`}
                      </span>
                      <a 
                        href={`https://youtube.com/${data.channel.customUrl || "channel/" + data.channel.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-neutral-400 hover:text-red-600 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                  <p className="text-neutral-500 max-w-2xl line-clamp-2 mb-6 text-sm leading-relaxed">
                    {data.channel.description}
                  </p>
                  <div className="flex flex-wrap justify-center md:justify-start gap-4">
                    <div className="flex items-center gap-2 text-neutral-500 text-sm">
                      <Calendar className="w-4 h-4" />
                      Joined {formatDate(data.channel.publishedAt)}
                    </div>
                    <button 
                      onClick={generateInsights}
                      disabled={insightLoading}
                      className="flex items-center gap-2 bg-neutral-900 text-white px-4 py-1.5 rounded-full text-xs font-bold hover:bg-neutral-800 transition-all disabled:opacity-50"
                    >
                      {insightLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <TrendingUp className="w-3 h-3" />}
                      Generate AI Insights
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 w-full md:w-auto">
                  {[
                    { icon: Users, label: "Subscribers", value: formatNumber(data.channel.statistics.subscriberCount), color: "text-blue-600" },
                    { icon: Eye, label: "Total Views", value: formatNumber(data.channel.statistics.viewCount), color: "text-purple-600" },
                    { icon: Video, label: "Videos", value: formatNumber(data.channel.statistics.videoCount), color: "text-green-600" }
                  ].map((stat, i) => (
                    <div key={i} className="bg-neutral-50 p-4 rounded-2xl text-center min-w-[100px]">
                      <stat.icon className={cn("w-5 h-5 mx-auto mb-2", stat.color)} />
                      <p className="text-xl font-black">{stat.value}</p>
                      <p className="text-[10px] uppercase font-bold text-neutral-400 tracking-widest">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* AI Insights Section */}
              {insight && (
                <motion.section 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-neutral-900 text-white p-8 rounded-3xl shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <TrendingUp className="w-32 h-32" />
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-xl font-black mb-4 flex items-center gap-2">
                      <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      AI Growth Insights
                    </h3>
                    <div className="prose prose-invert max-w-none text-neutral-300 text-sm leading-relaxed">
                      {insight.split('\n').map((line, i) => (
                        <p key={i} className="mb-2">{line}</p>
                      ))}
                    </div>
                  </div>
                </motion.section>
              )}

              {/* Analytics Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Chart */}
                <section className="lg:col-span-2 bg-white p-8 rounded-3xl border border-neutral-200 shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-lg font-bold">Recent Performance</h3>
                      <p className="text-sm text-neutral-500">Views across the last 10 videos</p>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex items-center gap-1.5 bg-neutral-100 px-3 py-1.5 rounded-lg text-xs font-bold">
                        <div className="w-2 h-2 rounded-full bg-red-500" />
                        Views
                      </div>
                    </div>
                  </div>
                  
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis 
                          dataKey="name" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fill: "#a3a3a3" }}
                          interval={0}
                          hide
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fill: "#a3a3a3" }}
                          tickFormatter={(val) => formatNumber(val)}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: "16px", 
                            border: "none", 
                            boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                            fontSize: "12px"
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="views" 
                          stroke="#ef4444" 
                          strokeWidth={3}
                          fillOpacity={1} 
                          fill="url(#colorViews)" 
                          animationDuration={1500}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Engagement Breakdown */}
                <section className="bg-white p-8 rounded-3xl border border-neutral-200 shadow-sm">
                  <h3 className="text-lg font-bold mb-6">Engagement Ratio</h3>
                  <div className="space-y-6">
                    {data.recentVideos.slice(0, 3).map((video, i) => {
                      const views = parseInt(video.statistics.viewCount, 10);
                      const likes = parseInt(video.statistics.likeCount, 10);
                      const ratio = ((likes / views) * 100).toFixed(1);
                      
                      return (
                        <div key={i} className="group cursor-pointer">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                              <img src={video.thumbnails.default.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold truncate group-hover:text-red-600 transition-colors">{video.title}</p>
                              <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-tighter">{formatNumber(views)} views</p>
                            </div>
                          </div>
                          <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(parseFloat(ratio) * 5, 100)}%` }}
                              className="bg-red-500 h-full rounded-full"
                            />
                          </div>
                          <div className="flex justify-between mt-1">
                            <span className="text-[10px] font-bold text-neutral-400">Like Ratio</span>
                            <span className="text-[10px] font-bold text-red-600">{ratio}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="mt-8 pt-8 border-t border-neutral-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold">Avg. Comments</span>
                      <span className="text-sm font-black">
                        {formatNumber(data.recentVideos.reduce((acc, v) => acc + parseInt(v.statistics.commentCount || "0", 10), 0) / data.recentVideos.length)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">Avg. Likes</span>
                      <span className="text-sm font-black">
                        {formatNumber(data.recentVideos.reduce((acc, v) => acc + parseInt(v.statistics.likeCount || "0", 10), 0) / data.recentVideos.length)}
                      </span>
                    </div>
                  </div>
                </section>
              </div>

              {/* Recent Videos List */}
              <section>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-black tracking-tight">Recent Content</h3>
                  <button className="text-sm font-bold text-red-600 hover:underline flex items-center gap-1">
                    View All <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {data.recentVideos.map((video, i) => (
                    <motion.div 
                      key={video.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-white rounded-2xl border border-neutral-200 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group"
                    >
                      <div className="relative aspect-video">
                        <img 
                          src={video.thumbnails.medium?.url || video.thumbnails.default?.url} 
                          alt={video.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center">
                            <Play className="text-white w-6 h-6 fill-current" />
                          </div>
                        </div>
                        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                          {parseDuration(video.duration)}
                        </div>
                      </div>
                      <div className="p-4">
                        <h4 className="font-bold text-sm line-clamp-2 mb-3 group-hover:text-red-600 transition-colors">
                          {video.title}
                        </h4>
                        <div className="flex items-center justify-between text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                          <div className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {formatNumber(video.statistics.viewCount)}
                          </div>
                          <div className="flex items-center gap-1">
                            <ThumbsUp className="w-3 h-3" />
                            {formatNumber(video.statistics.likeCount)}
                          </div>
                          <div className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {formatNumber(video.statistics.commentCount)}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 py-12 mt-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center">
              <Youtube className="text-white w-5 h-5" />
            </div>
            <span className="font-bold">TubePulse</span>
          </div>
          <p className="text-sm text-neutral-400 font-medium">
            © 2026 TubePulse Analytics. Powered by YouTube Data API v3.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-neutral-400 hover:text-neutral-900 transition-colors"><Youtube className="w-5 h-5" /></a>
            <a href="#" className="text-neutral-400 hover:text-neutral-900 transition-colors"><TrendingUp className="w-5 h-5" /></a>
            <a href="#" className="text-neutral-400 hover:text-neutral-900 transition-colors"><BarChart3 className="w-5 h-5" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}
