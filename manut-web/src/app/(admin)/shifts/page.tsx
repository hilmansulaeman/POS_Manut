
'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { toast } from 'sonner'
import { Clock, DollarSign, ShoppingCart, User, AlertCircle, Loader2, ArrowRight, Wallet, CheckCircle, X } from 'lucide-react'

interface Shift {
    id: number
    startTime: string
    endTime: string | null
    initialCash: string | number
    finalCash: string | number | null
    expectedCash: string | number | null
    difference: string | number | null
    status: 'OPEN' | 'CLOSED'
    notes: string | null
    cashier: {
        name: string
        email: string
    }
    _count: {
        transactions: number
    }
}

export default function ShiftsPage() {
    const [shifts, setShifts] = useState<Shift[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedShift, setSelectedShift] = useState<Shift | null>(null)
    const [pagination, setPagination] = useState({ limit: 20, offset: 0, hasMore: false })
    const [filterStatus, setFilterStatus] = useState<string>('ALL')

    useEffect(() => {
        fetchShifts()
    }, [filterStatus])

    const fetchShifts = async () => {
        try {
            setLoading(true)
            const params: any = {}
            if (filterStatus !== 'ALL') {
                params.status = filterStatus
            }
            const response = await apiClient.get('/shifts', { params })
            // Handle Wrapped vs List response
            const data = response.data
            if (Array.isArray(data)) {
                setShifts(data)
            } else if (data && Array.isArray(data.data)) {
                setShifts(data.data)
            } else {
                setShifts([])
            }
            // Pagination not supported by backend yet, assume all returned
            setPagination({ limit: 100, offset: 0, hasMore: false })
        } catch (error) {
            console.error('Error fetching shifts:', error)
            toast.error('Gagal memuat data shift')
        } finally {
            setLoading(false)
        }
    }

    const formatCurrency = (amount: string | number | null) => {
        if (amount === null || amount === undefined) return 'Rp 0'
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(Number(amount))
    }

    const formatDateTime = (date: string | null) => {
        if (!date) return '-'
        return new Date(date).toLocaleString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const calculateDuration = (start: string, end: string | null) => {
        if (!end) return 'Ongoing'
        const diff = new Date(end).getTime() - new Date(start).getTime()
        const hours = Math.floor(diff / (1000 * 60 * 60))
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
        return `${hours}h ${minutes}m`
    }

    // Helper calculate Total Cash Sales
    const getCashSales = (shift: Shift) => {
        if (!shift.expectedCash) return 0
        return Number(shift.expectedCash) - Number(shift.initialCash)
    }

    if (loading && shifts.length === 0) {
        return (
            <div className="flex h-96 items-center justify-center">
                <Loader2 className="animate-spin text-gray-400" size={32} />
            </div>
        )
    }

    return (
        <div className="pb-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Shift Management</h1>
                    <p className="text-gray-600 mt-2">Track cashier shifts and cash flow reconciliation</p>
                </div>
                <div className="flex gap-3">
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 focus:ring-2 focus:ring-[#313131] outline-none cursor-pointer hover:bg-gray-50 transition-colors"
                    >
                        <option value="ALL">All Status</option>
                        <option value="OPEN">Open Only</option>
                        <option value="CLOSED">Closed Only</option>
                    </select>
                </div>
            </div>

            {shifts.length === 0 ? (
                <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-16 text-center">
                    <div className="mx-auto w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                        <Wallet className="text-gray-300" size={48} />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 mb-2">No Shifts Found</h3>
                    <p className="text-gray-500 font-medium">Start a shift from the POS to see data here.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {shifts.map((shift) => {
                        const isClosed = shift.status === 'CLOSED'
                        const difference = Number(shift.difference || 0)
                        const isBalanced = isClosed && difference === 0
                        const isOver = isClosed && difference > 0
                        const isShort = isClosed && difference < 0

                        return (
                            <div
                                key={shift.id}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-lg transition-all cursor-pointer group hover:border-[#313131] relative overflow-hidden"
                                onClick={() => setSelectedShift(shift)}
                            >
                                {/* Status Stripe */}
                                <div className={`absolute left-0 top-0 bottom-0 w-2 ${!isClosed ? 'bg-blue-500' :
                                    isBalanced ? 'bg-emerald-500' :
                                        isOver ? 'bg-emerald-500' : 'bg-red-500'
                                    }`} />

                                <div className="flex items-start justify-between mb-6 pl-4">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${!isClosed ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                                            }`}>
                                            <User size={24} />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="text-lg font-black text-gray-900">
                                                    Shift #{shift.id}
                                                </h3>
                                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${!isClosed ? 'bg-blue-100 text-blue-700' :
                                                    isBalanced ? 'bg-emerald-100 text-emerald-700' :
                                                        isOver ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                                    }`}>
                                                    {!isClosed ? 'ACTIVE' :
                                                        isBalanced ? 'BALANCED' :
                                                            isOver ? 'OVER' : 'SHORT'}
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-gray-500">{shift.cashier?.name}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm font-bold text-gray-900 mb-1 flex items-center justify-end gap-2">
                                            <Clock size={14} className="text-gray-400" />
                                            {formatDateTime(shift.startTime)}
                                        </div>
                                        <div className="text-xs font-medium text-gray-400">
                                            Duration: {calculateDuration(shift.startTime, shift.endTime)}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pl-4 border-t border-gray-100 pt-6">
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Initial Cash</p>
                                        <p className="font-bold text-gray-900">{formatCurrency(shift.initialCash)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Cash Sales</p>
                                        <p className="font-bold text-emerald-600">+{formatCurrency(getCashSales(shift))}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Difference</p>
                                        {isClosed ? (
                                            <p className={`font-bold ${isBalanced ? 'text-gray-400' :
                                                isOver ? 'text-emerald-600' : 'text-red-600'
                                                }`}>
                                                {difference > 0 ? '+' : ''}{formatCurrency(difference)}
                                            </p>
                                        ) : (
                                            <p className="text-gray-300 font-medium">-</p>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-end">
                                        <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-[#313131] group-hover:text-white transition-colors">
                                            <ArrowRight size={20} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Detail Modal */}
            {selectedShift && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedShift(null)}>
                    <div className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900">Shift Details #{selectedShift.id}</h2>
                                <p className="text-sm font-medium text-gray-500 mt-1 flex items-center gap-2">
                                    <User size={14} /> {selectedShift.cashier?.name}
                                </p>
                            </div>
                            <button onClick={() => setSelectedShift(null)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                                <X size={24} className="text-gray-500" />
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto">
                            <div className="grid grid-cols-2 gap-6 mb-8">
                                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <Clock size={14} /> Time Log
                                    </h3>
                                    <div className="space-y-4">
                                        <div>
                                            <span className="text-sm text-gray-500 block mb-1">Start Time</span>
                                            <span className="font-bold text-gray-900">{formatDateTime(selectedShift.startTime)}</span>
                                        </div>
                                        <div>
                                            <span className="text-sm text-gray-500 block mb-1">End Time</span>
                                            <span className="font-bold text-gray-900">{selectedShift.endTime ? formatDateTime(selectedShift.endTime) : <span className="text-blue-600 italic">Ongoing</span>}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                        <ShoppingCart size={14} /> Performance
                                    </h3>
                                    <div className="space-y-4">
                                        <div>
                                            <span className="text-sm text-gray-500 block mb-1">Total Transactions</span>
                                            <span className="font-bold text-xl text-gray-900">{selectedShift._count.transactions}</span>
                                        </div>
                                        <div>
                                            <span className="text-sm text-gray-500 block mb-1">Est. Cash Sales</span>
                                            <span className="font-bold text-xl text-emerald-600">+{formatCurrency(getCashSales(selectedShift))}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-blue-50/50 rounded-3xl border border-blue-100 p-8">
                                <h3 className="text-sm font-black text-blue-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                                    <DollarSign size={16} /> Cash Reconciliation
                                </h3>

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center p-4 bg-white rounded-xl border border-blue-50">
                                        <span className="font-medium text-gray-600">Initial Cash</span>
                                        <span className="font-bold text-gray-900">{formatCurrency(selectedShift.initialCash)}</span>
                                    </div>

                                    <div className="flex justify-between items-center p-4 bg-white rounded-xl border border-blue-50">
                                        <span className="font-medium text-gray-600">Cash Sales (System)</span>
                                        <span className="font-bold text-emerald-600">+{formatCurrency(getCashSales(selectedShift))}</span>
                                    </div>

                                    <div className="h-px bg-blue-200 my-2 border-t border-dashed" />

                                    <div className="flex justify-between items-center p-4 bg-blue-100 rounded-xl border border-blue-200">
                                        <span className="font-black text-blue-900">Expected Cash</span>
                                        <span className="font-black text-blue-900 text-lg">{formatCurrency(selectedShift.expectedCash || Number(selectedShift.initialCash))}</span>
                                    </div>

                                    <div className="flex justify-between items-center p-4 bg-white rounded-xl border border-blue-50 mt-4">
                                        <span className="font-medium text-gray-600">Actual Counted Cash</span>
                                        <span className="font-bold text-gray-900 text-lg">{selectedShift.finalCash ? formatCurrency(selectedShift.finalCash) : '-'}</span>
                                    </div>
                                </div>

                                {selectedShift.status === 'CLOSED' && (
                                    <div className={`mt-6 p-4 rounded-xl flex justify-between items-center border-2 ${Number(selectedShift.difference) === 0 ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
                                        Number(selectedShift.difference) > 0 ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
                                            'bg-red-50 border-red-100 text-red-800'
                                        }`}>
                                        <span className="font-black flex items-center gap-2">
                                            {Number(selectedShift.difference) === 0 ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                                            DIFFERENCE
                                        </span>
                                        <span className="font-black text-xl">
                                            {Number(selectedShift.difference) > 0 ? '+' : ''}
                                            {formatCurrency(selectedShift.difference)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {selectedShift.notes && (
                                <div className="mt-6 bg-yellow-50 border border-yellow-100 p-6 rounded-2xl">
                                    <h4 className="font-bold text-yellow-900 text-sm mb-2 flex items-center gap-2">
                                        <AlertCircle size={16} /> Notes
                                    </h4>
                                    <p className="text-yellow-800 font-medium italic">"{selectedShift.notes}"</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end">
                            <button
                                onClick={() => setSelectedShift(null)}
                                className="px-8 py-3 bg-gray-900 hover:bg-black text-white rounded-xl font-bold transition-all shadow-lg shadow-gray-200"
                            >
                                Close Detail
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
