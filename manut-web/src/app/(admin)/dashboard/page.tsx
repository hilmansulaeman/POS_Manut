'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'
import { useRouter } from 'next/navigation'
import { TrendingUp, TrendingDown, Package, Users, Receipt, DollarSign, ArrowRight, AlertTriangle, AlertCircle, Heart, ArrowUpRight, LayoutGrid, Calendar, Wallet } from 'lucide-react'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Legend } from 'recharts'
import Link from 'next/link'

interface DashboardData {
    summary: {
        totalProducts: number
        totalCustomers: number
        totalTransactions: number
        totalRevenue: number
        transactionsToday: number
        revenueChange: number
        netProfitToday: number
    }
    recentTransactions: {
        id: number
        transactionNo: string
        total: number
        status: string
        createdAt: string
        customer: { name: string } | null
        payment: { method: string } | null
    }[]
    lowStockItems: {
        id: number
        quantity: number
        minStock: number
        product: {
            name: string
            sku: string
        }
        store: { name: string }
    }[]
    topSellingProducts: {
        name: string
        sku: string
        imageUrl: string | null
        quantity: number
    }[]
    salesChart: {
        date: string
        revenue: number
        profit: number
    }[]
    paymentChart: {
        name: string
        value: number
    }[]
}

export default function DashboardPage() {
    const [data, setData] = useState<DashboardData | null>(null)
    const [loading, setLoading] = useState(true)

    const router = useRouter()

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/dashboard/stats')
                if (response.data.success) {
                    setData(response.data.data)
                }

                // Check role for redirect
                const sessionRes = await apiClient.get('/auth/session')
                if (sessionRes.data.success && sessionRes.data.user.role === 'CASHIER') {
                    router.push('/pos')
                }
            } catch (error) {
                console.error('Error fetching dashboard stats:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchData()
    }, [])

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[70vh]">
                <div className="flex flex-col items-center gap-6">
                    <div className="relative w-16 h-16">
                        <div className="absolute inset-0 border-4 border-gray-100 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-[#313131] border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    <div>
                        <p className="text-[#313131] font-black text-xs uppercase tracking-[0.2em] text-center">Initializing</p>
                        <p className="text-gray-400 font-bold text-center mt-1">Synchronizing dashboard data...</p>
                    </div>
                </div>
            </div>
        )
    }

    if (!data) return null

    const statCards = [
        {
            title: 'Net Profit Today',
            value: formatCurrency(data.summary.netProfitToday || 0),
            icon: Heart,
            isSpecial: true,
            color: 'bg-white',
            textColor: 'text-indigo-600',
            bgColor: 'bg-white/20',
            change: null
        },
        {
            title: 'Gross Revenue',
            value: formatCurrency(data.summary.totalRevenue),
            icon: Wallet,
            isSpecial: false,
            textColor: 'text-emerald-600',
            bgColor: 'bg-emerald-50',
            change: data.summary.revenueChange
        },
        {
            title: 'Transactions Today',
            value: data.summary.transactionsToday.toLocaleString(),
            subValue: `Total: ${data.summary.totalTransactions}`,
            icon: Receipt,
            isSpecial: false,
            textColor: 'text-indigo-600',
            bgColor: 'bg-indigo-50',
            change: null
        },
        {
            title: 'Catalog Items',
            value: data.summary.totalProducts.toLocaleString(),
            icon: Package,
            isSpecial: false,
            textColor: 'text-amber-600',
            bgColor: 'bg-amber-50',
            change: null
        },
        {
            title: 'Loyal Customers',
            value: data.summary.totalCustomers.toLocaleString(),
            icon: Users,
            isSpecial: false,
            textColor: 'text-rose-600',
            bgColor: 'bg-rose-50',
            change: null
        },
    ]

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white/80 backdrop-blur-md p-6 border border-gray-100 shadow-2xl rounded-[1.5rem] min-w-[200px]">
                    <p className="font-black text-gray-900 mb-4 pb-2 border-b border-gray-50 flex items-center justify-between">
                        {label}
                        <Calendar size={14} className="text-gray-300" />
                    </p>
                    <div className="space-y-3">
                        {payload.map((entry: any, index: number) => (
                            <div key={index} className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                                    <span className="text-[10px] font-black text-gray-400 capitalize uppercase tracking-widest">{entry.name}</span>
                                </div>
                                <span className="text-sm font-black text-gray-900">{formatCurrency(entry.value)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )
        }
        return null
    }

    const COLORS = ['#313131', '#4f46e5', '#10b981', '#f59e0b', '#ef4444']

    return (
        <div className="pb-12 max-w-7xl mx-auto">
            {/* Premium Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tight">Executive Dashboard</h1>
                    <p className="text-gray-500 mt-2 font-medium">Real-time intelligence for your coffee network</p>
                </div>
                <div className="flex items-center gap-3 bg-white p-2 rounded-[1.25rem] shadow-sm border border-gray-100">
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                        <Calendar size={18} />
                    </div>
                    <span className="text-xs font-black text-gray-600 uppercase tracking-widest mr-2">{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-10">
                {statCards.map((card) => {
                    const Icon = card.icon
                    return (
                        <div
                            key={card.title}
                            className={`rounded-[2.5rem] shadow-sm p-8 border transition-all hover:shadow-xl hover:-translate-y-1 group relative overflow-hidden ${card.isSpecial
                                ? 'bg-gradient-to-br from-[#313131] to-black border-transparent text-white ring-8 ring-[#313131]/5'
                                : 'bg-white border-gray-100'
                                }`}
                        >
                            {card.isSpecial && (
                                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl" />
                            )}
                            <div className="flex items-start justify-between mb-8">
                                <div className={`${card.bgColor} p-4 rounded-2xl group-hover:scale-110 transition-transform duration-500 shadow-inner`}>
                                    <Icon size={24} className={card.isSpecial ? 'text-white' : card.textColor} />
                                </div>
                                {card.change !== null && (
                                    <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-100">
                                        <TrendingUp size={12} className="font-bold" />
                                        <span className="text-[10px] font-black">{card.change}%</span>
                                    </div>
                                )}
                            </div>
                            <div className="relative z-10">
                                <h3 className={`${card.isSpecial ? 'text-white/60' : 'text-gray-400'} font-black text-[10px] uppercase tracking-[0.15em] mb-2`}>{card.title}</h3>
                                <div className="space-y-1">
                                    <h2 className={`text-2xl font-black ${card.isSpecial ? 'text-white' : 'text-gray-900'}`}>{card.value}</h2>
                                    {card.subValue && (
                                        <p className={`text-[10px] font-bold ${card.isSpecial ? 'text-white/40' : 'text-gray-400'}`}>{card.subValue}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Visual Intelligence - Area Chart */}
                <div className="lg:col-span-2 bg-white rounded-[3rem] shadow-sm p-10 border border-gray-100">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-10 gap-4">
                        <div>
                            <h2 className="text-2xl font-black text-gray-900">Financial Performance</h2>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">7-Day Revenue Matrix</p>
                        </div>
                        <div className="flex items-center gap-6 bg-gray-50 px-6 py-3 rounded-2xl border border-gray-100">
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-[#313131] shadow-[0_0_8px_rgba(49,49,49,0.3)]" />
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Revenue</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]" />
                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Net Profit</span>
                            </div>
                        </div>
                    </div>

                    <div className="h-[380px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data.salesChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#313131" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#313131" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f9fafb" />
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 800 }}
                                    dy={15}
                                    textAnchor="middle"
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 800 }}
                                    dx={-10}
                                    tickFormatter={(value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : `${(value / 1000).toFixed(0)}k`}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    name="revenue"
                                    stroke="#313131"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorRevenue)"
                                    animationDuration={2000}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="profit"
                                    name="profit"
                                    stroke="#10b981"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorProfit)"
                                    animationDuration={2500}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Stock Watch - Critical List */}
                <div className="bg-white rounded-[3rem] shadow-sm p-10 border border-gray-100 flex flex-col">
                    <div className="flex items-center justify-between mb-10">
                        <div className="flex items-center gap-3">
                            <div className="bg-red-50 p-3 rounded-2xl text-red-600 shadow-inner">
                                <AlertTriangle size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-gray-900">Inventory Alerts</h2>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Stock thresholds</p>
                            </div>
                        </div>
                        <Link href="/inventory" className="p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl transition-all">
                            <ArrowUpRight size={20} className="text-gray-400" />
                        </Link>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-5 custom-scrollbar">
                        {data.lowStockItems.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-center py-10">
                                <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
                                    <Package className="text-emerald-500" size={32} />
                                </div>
                                <p className="text-gray-900 font-black">All Clear</p>
                                <p className="text-xs text-gray-400 mt-2 font-bold px-6">Your inventory levels are currently within safe limits.</p>
                            </div>
                        ) : (
                            data.lowStockItems.map((item) => (
                                <div key={item.id} className="group flex items-center justify-between p-5 rounded-[1.5rem] bg-gray-50 border border-transparent hover:border-[#313131]/10 hover:bg-white transition-all duration-300">
                                    <div className="flex-1 min-w-0 mr-4">
                                        <p className="text-sm font-black text-gray-900 truncate uppercase tracking-wide">
                                            {item.product.name}
                                        </p>
                                        <p className="text-[10px] font-bold text-gray-400 mt-1">SKU: {item.product.sku}</p>
                                    </div>
                                    <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${item.quantity === 0
                                        ? 'bg-red-500 text-white'
                                        : 'bg-[#313131] text-white'
                                        }`}>
                                        {item.quantity === 0 ? 'Out' : `${item.quantity} Units`}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <button className="w-full mt-8 py-4 bg-gray-50 text-gray-400 font-black text-[10px] uppercase tracking-[0.2em] rounded-2xl hover:bg-[#313131] hover:text-white transition-all group">
                        Run Full Inventory Audit <ArrowRight size={12} className="inline ml-2 group-hover:translate-x-1 transition-transform" />
                    </button>
                </div>
            </div>

            {/* Bottom Row: Top Selling and Payment Mix */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                {/* Product Leaderboard */}
                <div className="bg-white rounded-[3rem] shadow-sm p-10 border border-gray-100">
                    <div className="flex items-center justify-between mb-10">
                        <div className="flex items-center gap-3">
                            <div className="bg-amber-50 p-3 rounded-2xl text-amber-600 shadow-inner">
                                <TrendingUp size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-gray-900">Leaderboard</h2>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Top Velocity Items</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-8">
                        {data.topSellingProducts.length === 0 ? (
                            <div className="text-center py-10 text-gray-400 font-bold">Initializing sales database...</div>
                        ) : (
                            data.topSellingProducts.map((item, index) => {
                                const maxQty = data.topSellingProducts[0].quantity || 1
                                const percentage = (item.quantity / maxQty) * 100
                                return (
                                    <div key={item.sku} className="group">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-5">
                                                <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center text-xs font-black text-gray-400 group-hover:bg-[#313131] group-hover:text-white transition-all shadow-inner">
                                                    #{index + 1}
                                                </div>
                                                <div>
                                                    <p className="text-base font-black text-gray-900 leading-tight">{item.name}</p>
                                                    <p className="text-[10px] font-black text-gray-400 mt-0.5 uppercase tracking-widest">ID: {item.sku}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">{item.quantity} SOLD</p>
                                            </div>
                                        </div>
                                        <div className="w-full bg-gray-50 rounded-full h-3 overflow-hidden shadow-inner">
                                            <div
                                                className="bg-gradient-to-r from-gray-700 to-[#313131] h-full rounded-full transition-all duration-[2000ms] shadow-[0_0_10px_rgba(49,49,49,0.2)]"
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>

                {/* Economic Distribution - Pie Chart */}
                <div className="bg-white rounded-[3rem] shadow-sm p-10 border border-gray-100 flex flex-col">
                    <div className="flex items-center gap-3 mb-10">
                        <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-600 shadow-inner">
                            <LayoutGrid size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-gray-900">Economic Mix</h2>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Revenue Sources</p>
                        </div>
                    </div>

                    <div className="flex-1 min-h-[350px] flex items-center justify-center relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.paymentChart}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={110}
                                    paddingAngle={8}
                                    dataKey="value"
                                    animationDuration={2500}
                                >
                                    {data.paymentChart.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="focus:outline-none" />
                                    ))}
                                </Pie>
                                <Tooltip
                                    content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            return (
                                                <div className="bg-white/90 backdrop-blur-md p-4 border border-gray-100 shadow-2xl rounded-2xl">
                                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{payload[0].name}</p>
                                                    <p className="text-lg font-black text-gray-900">{formatCurrency(Number(payload[0].value))}</p>
                                                </div>
                                            )
                                        }
                                        return null
                                    }}
                                />
                                <Legend
                                    verticalAlign="bottom"
                                    height={36}
                                    content={({ payload }) => (
                                        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 mt-10">
                                            {payload?.map((entry: any, index: number) => (
                                                <div key={index} className="flex items-center gap-3">
                                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                                                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{entry.value}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>

                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-12 text-center pointer-events-none">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Portfolio</p>
                            <p className="text-3xl font-black text-gray-900">
                                {data.summary.totalRevenue >= 1000000
                                    ? `${(data.summary.totalRevenue / 1000000).toFixed(1)}M`
                                    : `${(data.summary.totalRevenue / 1000).toFixed(0)}k`}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Audit Log - Recent Transactions */}
            <div className="mt-8 bg-white rounded-[3rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-10 py-8 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900">Audit Journal</h2>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Live Transaction Stream</p>
                    </div>
                    <Link href="/transactions" className="flex items-center gap-3 px-6 py-3 bg-white border border-gray-100 text-[10px] font-black text-[#313131] uppercase tracking-widest rounded-2xl hover:bg-[#313131] hover:text-white transition-all shadow-sm group">
                        Access Full Archive
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 font-black text-[10px] text-gray-400 uppercase tracking-[0.2em]">
                            <tr>
                                <th className="px-10 py-6">Trace ID</th>
                                <th className="px-10 py-6">Entity</th>
                                <th className="px-10 py-6">Liquidity</th>
                                <th className="px-10 py-6">Verification</th>
                                <th className="px-10 py-6 text-right">Timestamp</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 uppercase tracking-tighter">
                            {data.recentTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-10 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                                                <LayoutGrid className="text-gray-200" size={32} />
                                            </div>
                                            <p className="text-gray-400 font-bold">Awaiting first settlement...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.recentTransactions.map((txn) => (
                                    <tr key={txn.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-10 py-6 font-black text-gray-900">
                                            <span className="text-gray-300 mr-2 group-hover:text-[#313131] transition-colors">#</span>
                                            {txn.transactionNo}
                                        </td>
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                                                    <Users size={14} />
                                                </div>
                                                <span className="text-xs font-black text-gray-500">
                                                    {txn.customer?.name || 'Open Tender'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-10 py-6">
                                            <span className="text-base font-black text-gray-900">{formatCurrency(Number(txn.total))}</span>
                                        </td>
                                        <td className="px-10 py-6">
                                            <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${txn.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100' :
                                                txn.status === 'PENDING' ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-100' :
                                                    'bg-gray-100 text-gray-500'
                                                }`}>
                                                <div className={`w-1.5 h-1.5 rounded-full ${txn.status === 'COMPLETED' ? 'bg-emerald-500' : txn.status === 'PENDING' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                                                {txn.status}
                                            </span>
                                        </td>
                                        <td className="px-10 py-6 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            {formatDateTime(txn.createdAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
