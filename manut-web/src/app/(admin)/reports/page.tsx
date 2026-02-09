'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    BarChart3,
    TrendingUp,
    CreditCard,
    Calendar,
    Download,
    DollarSign,
    LayoutGrid,
    PieChart,
    ArrowRight
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

export default function ReportsPage() {
    const [dateRange, setDateRange] = useState('Today')
    const [loading, setLoading] = useState(true)
    const [summary, setSummary] = useState({
        totalSales: 0,
        totalTransactions: 0,
        averageTransaction: 0
    })
    const [topProducts, setTopProducts] = useState<any[]>([])

    useEffect(() => {
        fetchReportData()
    }, [dateRange])

    const fetchReportData = async () => {
        setLoading(true)
        try {
            const { startDate, endDate } = getDateRangeParams(dateRange)

            const [summaryRes, topProductsRes] = await Promise.all([
                apiClient.get('/reports/sales-summary', { params: { startDate, endDate } }),
                apiClient.get('/reports/top-products', { params: { startDate, endDate, limit: 10 } })
            ])

            if (summaryRes.data.summary) {
                setSummary(summaryRes.data.summary)
            } else if (summaryRes.data && summaryRes.data.data && summaryRes.data.data.summary) {
                setSummary(summaryRes.data.data.summary)
            }

            const tpData = topProductsRes.data
            if (Array.isArray(tpData)) {
                setTopProducts(tpData)
            } else if (tpData && Array.isArray(tpData.data)) {
                setTopProducts(tpData.data)
            } else {
                setTopProducts([])
            }
        } catch (error) {
            console.error('Error fetching reports:', error)
        } finally {
            setLoading(false)
        }
    }

    const getDateRangeParams = (range: string) => {
        const end = new Date()
        const start = new Date()
        end.setHours(23, 59, 59, 999)
        start.setHours(0, 0, 0, 0)

        switch (range) {
            case 'Today':
                break;
            case 'Week':
                start.setDate(start.getDate() - 7)
                break;
            case 'Month':
                start.setMonth(start.getMonth() - 1)
                break;
            case 'Year':
                start.setFullYear(start.getFullYear() - 1)
                break;
        }

        return {
            startDate: start.toISOString(),
            endDate: end.toISOString()
        }
    }

    const handleExport = () => {
        let csvContent = "Sales Report - " + dateRange + "\n\n"
        csvContent += "SALES SUMMARY\n"
        csvContent += "Total Sales," + summary.totalSales + "\n"
        csvContent += "Total Transactions," + summary.totalTransactions + "\n"
        csvContent += "Average Transaction," + summary.averageTransaction + "\n\n"
        csvContent += "TOP SELLING PRODUCTS\n"
        csvContent += "Product Name,Category,Quantity Sold,Total Revenue\n"

        topProducts.forEach(item => {
            csvContent += `"${item.product.name}","${item.product.category}",${item.stats.totalQuantitySold},${item.stats.totalRevenue}\n`
        })

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        const url = URL.createObjectURL(blob)

        link.setAttribute('href', url)
        link.setAttribute('download', `sales-report-${dateRange.toLowerCase()}-${new Date().toISOString().split('T')[0]}.csv`)
        link.style.visibility = 'hidden'

        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const summaryStats = [
        {
            label: 'Total Revenue',
            value: formatCurrency(summary.totalSales),
            desc: 'Gross sales volume',
            icon: DollarSign,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
            border: 'border-emerald-100'
        },
        {
            label: 'Transactions',
            value: summary.totalTransactions,
            desc: 'Total orders placed',
            icon: CreditCard,
            color: 'text-[#313131]',
            bg: 'bg-gray-100',
            border: 'border-gray-200'
        },
        {
            label: 'Average Order',
            value: formatCurrency(summary.averageTransaction),
            desc: 'Value per checkout',
            icon: TrendingUp,
            color: 'text-indigo-600',
            bg: 'bg-indigo-50',
            border: 'border-indigo-100'
        },
    ]

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-3xl font-black text-gray-900">Reports & Analytics</h1>
                    <p className="text-gray-600 mt-2">Comprehensive overview of store performance metrics</p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                    {/* Date Selector */}
                    <div className="flex bg-gray-100/50 p-1.5 rounded-[1.25rem] border border-gray-200">
                        {['Today', 'Week', 'Month', 'Year'].map((range) => (
                            <button
                                key={range}
                                onClick={() => setDateRange(range)}
                                className={`px-4 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${dateRange === range
                                    ? 'bg-[#313131] text-white shadow-lg'
                                    : 'text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                {range}
                            </button>
                        ))}
                    </div>

                    <button
                        onClick={handleExport}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-gray-100 text-gray-900 rounded-2xl hover:bg-gray-50 transition-all font-black text-xs uppercase tracking-widest"
                    >
                        <Download size={18} />
                        <span>Export CSV</span>
                    </button>
                </div>
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {summaryStats.map((stat, index) => (
                    <div key={index} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 relative overflow-hidden group">
                        <div className={`absolute top-0 right-0 w-32 h-32 ${stat.bg} rounded-full -mr-16 -mt-16 opacity-20 group-hover:scale-110 transition-transform duration-500`} />
                        <div className="relative z-10">
                            <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color} inline-flex mb-6`}>
                                <stat.icon className="w-6 h-6" />
                            </div>
                            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{stat.label}</h3>
                            <p className="text-3xl font-black text-gray-900">{loading ? '...' : stat.value}</p>
                            <p className="text-xs text-gray-400 mt-2 font-bold">{stat.desc}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
                {/* Visual Analytics Placeholder */}
                <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-10">
                        <div>
                            <h2 className="text-2xl font-black text-gray-900">Sales Velocity</h2>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Transaction flow over time</p>
                        </div>
                        <div className="flex items-center gap-2 bg-gray-50 px-4 py-2 rounded-xl text-[10px] font-black text-gray-500 uppercase tracking-widest">
                            <Calendar size={14} />
                            {dateRange}
                        </div>
                    </div>

                    <div className="h-[400px] flex items-center justify-center bg-gray-50 rounded-[2.5rem] border-2 border-dashed border-gray-200">
                        <div className="text-center p-10">
                            <div className="bg-white p-6 rounded-full shadow-sm inline-block mb-6">
                                <BarChart3 className="w-12 h-12 text-gray-300 mx-auto" />
                            </div>
                            <p className="text-gray-900 font-black text-lg">Growth Trends</p>
                            <p className="text-sm text-gray-400 mt-2 max-w-xs mx-auto">Interactive charts are being rendered. Detailed velocity data will appear here shortly.</p>
                        </div>
                    </div>
                </div>

                {/* Popular Insights */}
                <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-gray-100 flex flex-col">
                    <div className="mb-10">
                        <h2 className="text-2xl font-black text-gray-900">Category Mix</h2>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Revenue distribution</p>
                    </div>

                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                        <div className="relative w-48 h-48 mb-10">
                            <div className="absolute inset-0 border-[20px] border-emerald-50 rounded-full" />
                            <div className="absolute inset-0 border-[20px] border-emerald-500 rounded-full border-t-transparent border-r-transparent -rotate-45" />
                            <div className="absolute inset-0 flex items-center justify-center flex-col">
                                <PieChart className="text-gray-200 mb-2" size={32} />
                                <span className="text-xs font-black text-gray-400 uppercase tracking-wider">Analysis</span>
                            </div>
                        </div>

                        <div className="w-full space-y-4">
                            <div className="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-2xl">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                    <span className="text-xs font-bold text-gray-700">Top Performing</span>
                                </div>
                                <span className="text-xs font-black text-gray-900">Calculated</span>
                            </div>
                            <div className="flex justify-between items-center px-4 py-3 bg-gray-50 rounded-2xl">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full bg-indigo-500" />
                                    <span className="text-xs font-bold text-gray-700">Emerging</span>
                                </div>
                                <span className="text-xs font-black text-gray-900">Pending</span>
                            </div>
                        </div>
                    </div>

                    <button className="w-full py-4 mt-6 border-2 border-gray-100 rounded-2xl text-[10px] font-black text-gray-400 uppercase tracking-widest hover:border-[#313131] hover:text-[#313131] transition-all flex items-center justify-center gap-2">
                        Detailed Mix Report <ArrowRight size={14} />
                    </button>
                </div>
            </div>

            {/* Top Products Table */}
            <div className="bg-white rounded-[3rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-10 py-8 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900">Leaderboard</h2>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Highest grossing inventory</p>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50/50">
                            <tr>
                                <th className="px-10 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Product Catalog</th>
                                <th className="px-10 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Classification</th>
                                <th className="px-10 py-5 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Volume Sold</th>
                                <th className="px-10 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Generated Revenue</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr><td colSpan={4} className="text-center py-20">
                                    <div className="flex flex-col items-center gap-4">
                                        <Loader2 className="animate-spin text-gray-200" size={32} />
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Compiling rankings...</p>
                                    </div>
                                </td></tr>
                            ) : topProducts.length === 0 ? (
                                <tr><td colSpan={4} className="text-center py-20">
                                    <div className="flex flex-col items-center gap-4">
                                        <LayoutGrid className="text-gray-100" size={48} />
                                        <p className="text-gray-400 font-bold">No sales performance data available for this range</p>
                                    </div>
                                </td></tr>
                            ) : (
                                topProducts.map((item, i) => (
                                    <tr key={i} className="hover:bg-gray-50 transition-colors group">
                                        <td className="px-10 py-6 whitespace-nowrap">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-xs font-black text-gray-400 group-hover:bg-[#313131] group-hover:text-white transition-colors">
                                                    #{i + 1}
                                                </div>
                                                <span className="text-base font-black text-gray-900">{item.product.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-10 py-6 whitespace-nowrap">
                                            <span className="text-xs font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">{item.product.category}</span>
                                        </td>
                                        <td className="px-10 py-6 whitespace-nowrap text-center">
                                            <span className="text-lg font-black text-gray-900">{item.stats.totalQuantitySold}</span>
                                            <span className="text-[10px] font-black text-gray-400 uppercase ml-2 tracking-widest">Units</span>
                                        </td>
                                        <td className="px-10 py-6 whitespace-nowrap text-right">
                                            <span className="text-xl font-black text-emerald-600 block">{formatCurrency(item.stats.totalRevenue)}</span>
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Gross Sales</span>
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

function Loader2({ size, className }: { size?: number, className?: string }) {
    return <LayoutGrid size={size} className={`animate-pulse ${className}`} />
}
