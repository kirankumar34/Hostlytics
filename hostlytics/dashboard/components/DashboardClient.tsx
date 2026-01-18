"use client";

import { useEffect, useState, useMemo } from 'react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import {
    ArrowUp, ArrowDown, ExternalLink, Activity, Server, Globe, Search,
    AlertTriangle, CheckCircle, Database, RefreshCw, Layers, TrendingUp, Zap, Radio
} from 'lucide-react';

export default function DashboardClient() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any[]>([]);
    const [providers, setProviders] = useState<string[]>([]);
    const [selectedProvider, setSelectedProvider] = useState<string>('all');
    const [viewMode, setViewMode] = useState<'list' | 'compare' | 'history'>('list');
    const [compareTier, setCompareTier] = useState<string>('standard');
    const [comparisonData, setComparisonData] = useState<any>(null);
    const [selectedHistoryPlanId, setSelectedHistoryPlanId] = useState<string>('');
    const [isSyncing, setIsSyncing] = useState(false);

    // Initial Load
    useEffect(() => {
        fetch('http://localhost:5000/providers')
            .then(res => res.json())
            .then(setProviders)
            .catch(console.error);
    }, []);

    const loadData = () => {
        setLoading(true);
        const url = selectedProvider === 'all'
            ? 'http://localhost:5000/plans'
            : `http://localhost:5000/plans?provider=${selectedProvider}`;

        fetch(url)
            .then(res => res.json())
            .then(wrapper => {
                const products = wrapper.data || [];
                setData(products);
                if (products.length > 0 && !selectedHistoryPlanId) {
                    setSelectedHistoryPlanId(products[0]._id);
                }
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    };

    useEffect(() => {
        loadData();
    }, [selectedProvider]);

    useEffect(() => {
        if (viewMode === 'compare') {
            fetch(`http://localhost:5000/compare?tier=${compareTier}`)
                .then(res => res.json())
                .then(setComparisonData)
                .catch(console.error);
        }
    }, [viewMode, compareTier]);

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            await fetch('http://localhost:5000/jobs/scrape', { method: 'POST' });
            setTimeout(() => {
                loadData();
                setIsSyncing(false);
            }, 3000);
        } catch (e) {
            console.error(e);
            setIsSyncing(false);
        }
    };

    // Derived State
    const totalProducts = data.length;
    const avgMarketPrice = data.reduce((acc, p) => acc + p.currentPrice, 0) / (totalProducts || 1);

    const selectedHistoryPlan = useMemo(() =>
        data.find(p => p._id === selectedHistoryPlanId) || data[0],
        [data, selectedHistoryPlanId]);

    const chartData = selectedHistoryPlan?.history || [];

    return (
        <div className="flex h-screen bg-[#050505] text-gray-100 font-sans overflow-hidden selection:bg-emerald-500/30">
            {/* Background Ambient Glow */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-emerald-900/10 blur-[120px] rounded-full"></div>
                <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-teal-900/10 blur-[120px] rounded-full"></div>
            </div>

            {/* Sidebar */}
            <aside className="w-72 hidden md:flex flex-col z-20 m-4 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/5 shadow-2xl relative overflow-hidden">
                <div className="h-20 flex items-center px-8 border-b border-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                            <Activity size={18} className="text-white" />
                        </div>
                        <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-200 to-white tracking-wide">
                            Hostlytics
                        </span>
                    </div>
                </div>

                <nav className="flex-1 px-4 py-8 space-y-2">
                    <div className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">Platform</div>
                    <NavItem
                        active={viewMode === 'list'}
                        onClick={() => setViewMode('list')}
                        label="Market Feed"
                        icon={<Database size={18} />}
                    />
                    <NavItem
                        active={viewMode === 'compare'}
                        onClick={() => setViewMode('compare')}
                        label="Compare Plans"
                        icon={<Layers size={18} />}
                    />
                    <div className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-widest mt-8 mb-2">Analytics</div>
                    <NavItem
                        active={viewMode === 'history'}
                        onClick={() => setViewMode('history')}
                        label="Price Trends"
                        icon={<TrendingUp size={18} />}
                    />
                </nav>

                <div className="p-6 border-t border-white/5 bg-black/20">
                    <button
                        onClick={handleSync}
                        disabled={isSyncing}
                        className={`w-full flex items-center justify-center gap-3 py-3 rounded-xl text-sm font-bold transition-all duration-300 border border-emerald-500/20 ${isSyncing ? 'bg-emerald-500/10 text-emerald-400 cursor-wait' : 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:scale-[1.02] hover:shadow-lg hover:shadow-emerald-900/20 text-white'}`}
                    >
                        <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                        {isSyncing ? 'Syncing...' : 'Sync Market Data'}
                    </button>
                    <div className="mt-4 flex items-center justify-center gap-2 text-[10px] text-gray-500 font-medium">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        System Operational
                    </div>
                </div>
            </aside>

            {/* Main Panel */}
            <main className="flex-1 overflow-y-auto z-10 relative">
                <header className="h-20 flex items-center justify-between px-10 sticky top-0 z-30 bg-[#050505]/80 backdrop-blur-md border-b border-white/5">
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">
                            {viewMode === 'list' && 'Market Intelligence'}
                            {viewMode === 'compare' && 'Competitive Analysis'}
                            {viewMode === 'history' && 'Historical Trends'}
                        </h1>
                        <p className="text-gray-500 text-xs mt-1">Live data from major hosting exchanges</p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                            <Radio size={14} className="text-emerald-400 animate-pulse" />
                            <span className="text-xs font-bold text-emerald-300">LIVE FEED</span>
                        </div>
                    </div>
                </header>

                <div className="p-10 max-w-7xl mx-auto space-y-10">

                    {/* VIEW MODE: LIST */}
                    {viewMode === 'list' && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <GlassStat title="Active Plans" value={totalProducts} icon={<Database size={20} className="text-emerald-400" />} />
                                <GlassStat title="Market Average" value={`₹${avgMarketPrice.toFixed(0)}`} icon={<Activity size={20} className="text-blue-400" />} />
                                <GlassStat title="Lowest Entry" value={`₹${Math.min(...data.map(d => d.currentPrice), 99999).toFixed(0)}`} icon={<ArrowDown size={20} className="text-teal-400" />} />
                                <GlassStat title="Deal Signals" value={data.filter(p => !p.active || p.currentPrice < p.averagePrice).length} icon={<Zap size={20} className="text-amber-400" />} highlight />
                            </div>

                            <div className="space-y-4">
                                <div className="flex justify-between items-center px-2">
                                    <h3 className="text-lg font-bold text-gray-200">Live Plans</h3>
                                    <div className="relative">
                                        <select
                                            value={selectedProvider}
                                            onChange={(e) => setSelectedProvider(e.target.value)}
                                            className="pl-4 pr-10 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-emerald-500/50 appearance-none hover:bg-white/10 transition"
                                        >
                                            <option value="all">All Providers</option>
                                            {providers.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                                        </select>
                                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                                            <ArrowDown size={14} />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid gap-3">
                                    {/* Table Header */}
                                    <div className="grid grid-cols-12 gap-4 px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        <div className="col-span-2">Provider</div>
                                        <div className="col-span-3">Plan</div>
                                        <div className="col-span-2 text-right">Price</div>
                                        <div className="col-span-2 text-right">Renewal</div>
                                        <div className="col-span-2 text-center">Status</div>
                                        <div className="col-span-1"></div>
                                    </div>

                                    {/* Cards */}
                                    {data.map((p) => {
                                        const isGoodDeal = p.currentPrice < p.averagePrice * 0.95;
                                        const isBadDeal = p.currentPrice > p.averagePrice * 1.05;

                                        return (
                                            <div key={p._id || p.url} className="group grid grid-cols-12 gap-4 items-center px-6 py-4 bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-emerald-500/30 rounded-xl transition-all duration-300 hover:shadow-lg hover:shadow-emerald-900/20 hover:-translate-y-0.5">
                                                <div className="col-span-2 font-bold text-gray-300 uppercase text-xs tracking-wide flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-gray-600 group-hover:bg-emerald-400 transition-colors"></div>
                                                    {p.provider}
                                                </div>
                                                <div className="col-span-3">
                                                    <div className="font-medium text-white">{p.name}</div>
                                                    <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] bg-white/5 text-gray-400 border border-white/5 uppercase tracking-wider">
                                                        {p.tier || 'STD'}
                                                    </span>
                                                </div>
                                                <div className="col-span-2 text-right">
                                                    <span className="font-bold text-emerald-400 text-lg">₹{p.currentPrice.toFixed(0)}</span>
                                                </div>
                                                <div className="col-span-2 text-right text-gray-500 text-xs font-mono">
                                                    {p.renewalPrice ? `₹${p.renewalPrice}` : '-'}
                                                </div>
                                                <div className="col-span-2 flex justify-center">
                                                    {isGoodDeal ? (
                                                        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]">
                                                            <Zap size={10} fill="currentColor" /> GREAT VAL
                                                        </span>
                                                    ) : isBadDeal ? (
                                                        <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                                                            HIGH COST
                                                        </span>
                                                    ) : (
                                                        <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-white/5 text-gray-500 border border-white/5">
                                                            STABLE
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="col-span-1 text-right">
                                                    <a href={p.url} target="_blank" className="p-2 inline-flex rounded-lg bg-white/5 text-gray-400 hover:text-white hover:bg-emerald-600 transition-colors">
                                                        <ExternalLink size={14} />
                                                    </a>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </>
                    )}

                    {/* VIEW MODE: COMPARE */}
                    {viewMode === 'compare' && (
                        <div className="bg-white/[0.02] backdrop-blur-sm border border-white/5 rounded-3xl p-8 min-h-[600px] relative">
                            <div className="absolute inset-0 bg-gradient-to-b from-emerald-900/5 to-transparent rounded-3xl pointer-events-none"></div>

                            <div className="flex justify-center mb-10 relative z-10">
                                <div className="inline-flex bg-black/40 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                                    {['entry', 'standard', 'premium'].map(t => (
                                        <button
                                            key={t}
                                            onClick={() => setCompareTier(t)}
                                            className={`px-6 py-2 rounded-xl text-sm font-bold capitalize transition-all duration-300 ${compareTier === t ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-700/30' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                                        >
                                            {t} Tier
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {comparisonData && comparisonData.comparison && (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
                                    {Object.keys(comparisonData.comparison).map(provider => {
                                        const plans = comparisonData.comparison[provider];
                                        if (!plans || plans.length === 0) return null;
                                        const plan = plans[0];
                                        const isBest = comparisonData.bestDeal._id === plan._id;

                                        return (
                                            <div key={provider} className={`flex flex-col bg-[#0f0f0f] border ${isBest ? 'border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.1)]' : 'border-white/5'} rounded-2xl p-6 hover:translate-y-[-4px] transition-all duration-300 group`}>
                                                {isBest && (
                                                    <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl rounded-tr-xl shadow-lg shadow-emerald-900/50 z-10">
                                                        WINNER
                                                    </div>
                                                )}
                                                <div className="text-gray-500 font-bold text-[10px] uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <div className={`w-1.5 h-1.5 rounded-full ${isBest ? 'bg-emerald-500' : 'bg-gray-600'}`}></div>
                                                    {provider}
                                                </div>

                                                <div className="h-14 mb-4">
                                                    <h4 className="font-bold text-white text-lg leading-tight group-hover:text-emerald-400 transition-colors">{plan.name}</h4>
                                                </div>

                                                <div className="mb-6 pb-6 border-b border-white/5">
                                                    <div className="flex items-baseline gap-1">
                                                        <span className="text-4xl font-extrabold text-white tracking-tight">₹{plan.currentPrice}</span>
                                                        <span className="text-gray-500 text-sm">/mo</span>
                                                    </div>
                                                    <div className="text-xs text-rose-400 mt-2 font-medium flex items-center gap-1">
                                                        <ArrowUp size={12} /> Renewal: ₹{plan.renewalPrice}
                                                    </div>
                                                </div>

                                                {/* Discount Badge */}
                                                {plan.bestCoupon && plan.bestCoupon !== 'None' && (
                                                    <div className="mb-4 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs px-3 py-2 rounded-lg flex items-center gap-2">
                                                        <Zap size={12} className="fill-amber-500 stroke-amber-500" />
                                                        <span className="font-bold">{plan.bestCoupon}</span>
                                                    </div>
                                                )}

                                                {/* Pricing Matrix */}
                                                {plan.pricingOptions && plan.pricingOptions.length > 0 && (
                                                    <div className="mb-6 bg-black/40 rounded-lg p-3 text-xs border border-white/5">
                                                        <div className="flex justify-between text-gray-500 font-semibold mb-2 pb-1 border-b border-white/5">
                                                            <span>Term</span>
                                                            <span>INR</span>
                                                            <span>Save</span>
                                                        </div>
                                                        <div className="space-y-2">
                                                            {plan.pricingOptions.map((opt: any) => (
                                                                <div key={opt.term} className="flex justify-between items-center text-gray-300">
                                                                    <span className="capitalize text-gray-400">{opt.term.replace('_', ' ')}</span>
                                                                    <div className="text-right">
                                                                        <span className="font-bold">₹{opt.price}</span>
                                                                    </div>
                                                                    <span className="text-emerald-400 font-bold">{opt.savings || '-'}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="space-y-3 mb-8 flex-1">
                                                    <SpecRow label="Storage" value={plan.specs?.storage || 'Unspecified'} />
                                                    <SpecRow label="Sites" value={plan.specs?.sites || '1'} />
                                                    <SpecRow label="Bandwidth" value={plan.specs?.bandwidth || 'Unmetered'} />
                                                    <SpecRow label="SSL" value={plan.specs?.ssl ? 'Included' : 'Paid'} highlight={plan.specs?.ssl} />
                                                </div>

                                                <a href={plan.url} target="_blank" className={`block w-full py-3 text-center rounded-xl text-sm font-bold transition-all duration-300 ${isBest ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20' : 'bg-white/5 hover:bg-white/10 text-white'}`}>
                                                    View Deal
                                                </a>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* VIEW MODE: HISTORY */}
                    {viewMode === 'history' && (
                        <div className="bg-white/[0.02] backdrop-blur-sm border border-white/5 rounded-3xl p-8 min-h-[500px] relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-900/10 to-transparent pointer-events-none"></div>

                            <div className="flex justify-between items-center mb-8 relative z-10">
                                <div>
                                    <h2 className="text-xl font-bold text-white">Price History Analysis</h2>
                                    <p className="text-sm text-gray-500 mt-1">Timeline of price fluctuations and renewal triggers</p>
                                </div>
                                <select
                                    className="px-4 py-2 bg-black/40 border border-white/10 rounded-xl text-sm text-gray-300 focus:outline-none focus:border-emerald-500 transition"
                                    value={selectedHistoryPlanId}
                                    onChange={(e) => setSelectedHistoryPlanId(e.target.value)}
                                >
                                    {data.map(p => (
                                        <option key={p._id} value={p._id}>
                                            {p.provider.toUpperCase()} - {p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="h-[400px] w-full relative z-10 p-4 bg-black/20 rounded-2xl border border-white/5">
                                {chartData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={chartData}>
                                            <defs>
                                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" strokeOpacity={0.3} />
                                            <XAxis
                                                dataKey="date"
                                                tickFormatter={d => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 12, fill: '#6b7280' }}
                                                dy={10}
                                            />
                                            <YAxis
                                                axisLine={false}
                                                tickLine={false}
                                                tick={{ fontSize: 12, fill: '#6b7280' }}
                                                domain={['auto', 'auto']}
                                                dx={-10}
                                            />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: '#111', borderRadius: '12px', border: '1px solid #333', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)' }}
                                                itemStyle={{ color: '#fff' }}
                                                formatter={(val: any) => [`₹${val}`, 'Price']}
                                                labelFormatter={(label) => new Date(label).toLocaleDateString()}
                                                cursor={{ stroke: '#10b981', strokeWidth: 1, strokeDasharray: '4 4' }}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="price"
                                                stroke="#10b981"
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill="url(#colorPrice)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-500">
                                        <Activity size={48} className="mb-4 text-gray-700" />
                                        <p>Insufficient historical data for this plan.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

function SpecRow({ label, value, highlight }: any) {
    return (
        <div className="flex justify-between text-xs py-2 border-b border-white/5 last:border-0">
            <span className="text-gray-500">{label}</span>
            <span className={`font-medium ${highlight ? 'text-emerald-400' : 'text-gray-300'}`}>{value}</span>
        </div>
    )
}

function GlassStat({ title, value, icon, highlight }: any) {
    return (
        <div className={`p-6 rounded-2xl border backdrop-blur-md relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-emerald-900/10 group ${highlight
                ? 'bg-gradient-to-br from-emerald-900/40 to-black/40 border-emerald-500/30'
                : 'bg-white/5 border-white/5 hover:bg-white/10'
            }`}>
            <div className="flex justify-between items-start">
                <div>
                    <p className={`text-xs font-bold uppercase tracking-wider mb-2 ${highlight ? 'text-emerald-300' : 'text-gray-500'}`}>{title}</p>
                    <p className={`text-2xl font-bold ${highlight ? 'text-white' : 'text-gray-200'}`}>{value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${highlight ? 'bg-emerald-500/20 shadow-inner' : 'bg-black/20'}`}>
                    {icon}
                </div>
            </div>
            {/* Glow Effect */}
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/5 blur-3xl group-hover:bg-emerald-500/10 transition-colors"></div>
        </div>
    )
}

function NavItem({ label, icon, active, count, onClick }: any) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm font-medium transition-all duration-300 relative overflow-hidden group ${active
                    ? 'text-white bg-gradient-to-r from-emerald-600/20 to-transparent border-l-2 border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`
            }>
            <div className="flex items-center gap-3 relative z-10">
                <span className={active ? 'text-emerald-400' : 'text-gray-500 group-hover:text-emerald-400 transition-colors'}>
                    {icon}
                </span>
                {label}
            </div>
            {count > 0 && (
                <span className="bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg shadow-emerald-500/40">
                    {count}
                </span>
            )}
        </button>
    )
}
