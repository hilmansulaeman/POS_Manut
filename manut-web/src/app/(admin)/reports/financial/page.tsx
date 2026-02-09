'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    ShoppingBag,
    Truck,
    Receipt,
    Info,
    Calendar,
    ArrowUpRight,
    ArrowDownRight,
    Loader2,
    Briefcase,
    PieChart as PieChartIcon
} from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { id } from 'date-fns/locale'

interface FinancialMetrics {
    grossSales: number
    totalPromoDiscount: number
    totalPointsDiscount: number
    totalDiscounts: number
    netSales: number
    cogs: number
    grossProfit: number
    totalExpenses: number
    netProfit: number
    grossMargin: number
    netMargin: number
}

interface ReportData {
    period: { start: string, end: string }
    metrics: FinancialMetrics
    transactionsCount: number
    expensesCount: number
}

export default function FinancialReportPage() {
    const [loading, setLoading] = useState(true)
    const [report, setReport] = useState<ReportData | null>(null)
    const [startDate, setStartDate] = useState(
        format(new Date().setDate(new Date().getDate() - 30), 'yyyy-MM-dd')
    )
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))

    const fetchReport = async () => {
        try {
            setLoading(true)
            const response = await apiClient.get(`/reports/financial?startDate=${startDate}&endDate=${endDate}`)
            const data = response.data

            if (data && data.success && data.data) {
                setReport(data.data)
            } else if (data && !data.success && data.data) { // Maybe just data?
                // If not successful or wrapped differently
                if (data.metrics) setReport(data) // If returned directly
            } else {
                // Fallback if structure is different (e.g. direct object)
                if (data && data.metrics) setReport(data)
            }
        } catch (error) {
            console.error('Fetch error:', error)
            toast.error('Gagal mengambil laporan keuangan')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchReport()
    }, [])

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount)
    }

    if (loading && !report) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh]">
                <Loader2 className="animate-spin text-indigo-600 mb-4" size={48} />
                <p className="text-gray-500 font-bold">Menyusun laporan keuangan...</p>
            </div>
        )
    }

    const m = report?.metrics

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
                        <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
                            <PieChartIcon className="text-white" size={28} />
                        </div>
                        Laporan Laba Rugi
                    </h1>
                    <p className="text-gray-500 mt-2 font-medium">Analisis mendalam performa keuangan toko Anda.</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex items-center gap-2 px-3">
                        <Calendar size={18} className="text-gray-400" />
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="bg-transparent border-none outline-none text-sm font-bold text-gray-700 force-visible-input"
                        />
                    </div>
                    <div className="w-4 h-px bg-gray-200" />
                    <div className="flex items-center gap-2 px-3">
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="bg-transparent border-none outline-none text-sm font-bold text-gray-700 force-visible-input"
                        />
                    </div>
                    <button
                        onClick={fetchReport}
                        disabled={loading}
                        className="bg-[#313131] hover:bg-black text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                    >
                        {loading ? '...' : 'Terapkan'}
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Net Sales */}
                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
                            <ShoppingBag size={24} />
                        </div>
                        <div className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg text-xs font-black uppercase">
                            <ArrowUpRight size={14} />
                            Sales
                        </div>
                    </div>
                    <p className="text-sm font-bold text-gray-500 mb-1 uppercase tracking-widest">Penjualan Bersih</p>
                    <h3 className="text-2xl font-black text-gray-900">{formatCurrency(m?.netSales || 0)}</h3>
                </div>

                {/* Gross Profit */}
                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                            <TrendingUp size={24} />
                        </div>
                        <div className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg uppercase">
                            Margin {m?.grossMargin.toFixed(1)}%
                        </div>
                    </div>
                    <p className="text-sm font-bold text-gray-500 mb-1 uppercase tracking-widest">Laba Kotor</p>
                    <h3 className="text-2xl font-black text-gray-900">{formatCurrency(m?.grossProfit || 0)}</h3>
                </div>

                {/* Total Expenses */}
                <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all duration-300">
                            <Receipt size={24} />
                        </div>
                        <div className="text-[10px] font-black text-amber-700 bg-amber-50 px-2 py-1 rounded-lg uppercase">
                            {report?.expensesCount} Beban
                        </div>
                    </div>
                    <p className="text-sm font-bold text-gray-500 mb-1 uppercase tracking-widest">Total Pengeluaran</p>
                    <h3 className="text-2xl font-black text-gray-900">{formatCurrency(m?.totalExpenses || 0)}</h3>
                </div>

                {/* Net Profit */}
                <div className="bg-indigo-600 p-6 rounded-[2rem] shadow-xl shadow-indigo-100 group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-white">
                            <Briefcase size={24} />
                        </div>
                        <div className="text-[10px] font-black text-white bg-white/20 px-2 py-1 rounded-lg uppercase">
                            Margin {m?.netMargin.toFixed(1)}%
                        </div>
                    </div>
                    <p className="text-sm font-bold text-white/70 mb-1 uppercase tracking-widest">Laba Bersih</p>
                    <h3 className="text-2xl font-black text-white">{formatCurrency(m?.netProfit || 0)}</h3>
                </div>
            </div>

            {/* Detailed P&L Statement */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-8 border-b border-gray-50">
                        <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
                            Rincian Laba Rugi
                            <Info size={16} className="text-gray-300" />
                        </h2>
                    </div>
                    <div className="p-8 space-y-6">
                        {/* Revenue Section */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-black text-indigo-600 uppercase tracking-[0.2em]">Pendapatan</h3>
                            <div className="flex justify-between items-center py-2 group cursor-default">
                                <span className="text-gray-600 font-medium">Penjualan Kotor (Gross Sales)</span>
                                <span className="text-gray-900 font-bold">{formatCurrency(m?.grossSales || 0)}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 text-red-500 group cursor-default">
                                <span className="font-medium italic">- Total Diskon (Voucher & Poin)</span>
                                <span className="font-bold">({formatCurrency(m?.totalDiscounts || 0)})</span>
                            </div>
                            <div className="flex justify-between items-center py-3 border-t border-gray-100 font-black text-gray-900 text-lg">
                                <span>Total Penjualan Bersih</span>
                                <span>{formatCurrency(m?.netSales || 0)}</span>
                            </div>
                        </div>

                        {/* Cost of Sales */}
                        <div className="space-y-4 pt-4">
                            <h3 className="text-xs font-black text-amber-600 uppercase tracking-[0.2em]">Harga Pokok Penjualan (HPP)</h3>
                            <div className="flex justify-between items-center py-2 text-red-500 group cursor-default">
                                <span className="text-gray-600 font-medium italic">Modal Produk yang Terjual</span>
                                <span className="font-bold">({formatCurrency(m?.cogs || 0)})</span>
                            </div>
                            <div className="flex justify-between items-center py-3 border-t border-gray-100 font-black text-[#313131] text-lg bg-gray-50/50 px-4 -mx-4 rounded-xl">
                                <span>Laba Kotor (Gross Profit)</span>
                                <span>{formatCurrency(m?.grossProfit || 0)}</span>
                            </div>
                        </div>

                        {/* Operating Expenses */}
                        <div className="space-y-4 pt-4">
                            <h3 className="text-xs font-black text-rose-600 uppercase tracking-[0.2em]">Beban Operasional</h3>
                            <div className="flex justify-between items-center py-2 text-red-500 group cursor-default">
                                <span className="text-gray-600 font-medium italic">Total Biaya & Pengeluaran</span>
                                <span className="font-bold">({formatCurrency(m?.totalExpenses || 0)})</span>
                            </div>
                            <div className="flex justify-between items-center py-4 border-t-4 border-double border-gray-100 font-black text-indigo-600 text-2xl">
                                <span>LABA BERSIH (NET PROFIT)</span>
                                <span>{formatCurrency(m?.netProfit || 0)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Breakdown Sidebar */}
                <div className="space-y-6">
                    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
                        <h3 className="text-lg font-black text-gray-900 mb-6">Efisiensi Bisnis</h3>
                        <div className="space-y-8">
                            <div className="space-y-2">
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="font-bold text-gray-500">Gross Margin</span>
                                    <span className="font-black text-emerald-600">{m?.grossMargin.toFixed(1)}%</span>
                                </div>
                                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                                        style={{ width: `${Math.min(100, m?.grossMargin || 0)}%` }}
                                    />
                                </div>
                                <p className="text-[10px] text-gray-400 font-medium">Persentase laba dari setiap rupiah penjualan setelah modal barang.</p>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="font-bold text-gray-500">Net Margin</span>
                                    <span className="font-black text-indigo-600">{m?.netMargin.toFixed(1)}%</span>
                                </div>
                                <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-indigo-500 rounded-full transition-all duration-1000"
                                        style={{ width: `${Math.min(100, m?.netMargin || 0)}%` }}
                                    />
                                </div>
                                <p className="text-[10px] text-gray-400 font-medium">Profitabilitas akhir bisnis Anda setelah semua biaya operasional.</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-[#313131] to-black p-8 rounded-[2.5rem] text-white shadow-xl">
                        <h3 className="text-lg font-bold mb-4">Statistik Volume</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white/10 p-4 rounded-2xl">
                                <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-1">Transaksi</p>
                                <p className="text-2xl font-black">{report?.transactionsCount}</p>
                            </div>
                            <div className="bg-white/10 p-4 rounded-2xl">
                                <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-1">Avg Ticket</p>
                                <p className="text-xl font-black truncate">{formatCurrency((m?.netSales || 0) / (report?.transactionsCount || 1))}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
