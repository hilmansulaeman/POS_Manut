'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'
import { Search, Filter, Eye, XCircle, AlertTriangle, Printer, Download, RotateCcw } from 'lucide-react'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { toast } from 'sonner'

interface Transaction {
    id: number
    transactionNo: string
    customer?: {
        id: number
        name: string
        phone: string
    }
    cashier?: {
        id: number
        name: string
    }
    store?: {
        name: string
        address?: string
        phone?: string
        receiptFooter?: string
    }
    total: number
    status: string
    paymentMethod?: string
    payment?: {
        method: string
        status: string
        metadata?: string
    }
    items?: {
        id: number
        quantity: number
        price: number
        subtotal: number
        product: {
            id: number
            name: string
            sku: string
        }
    }[]
    createdAt: string
}

export default function TransactionsPage() {
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // Modal & Action States
    const [showDetailModal, setShowDetailModal] = useState(false)
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)

    const [showVoidModal, setShowVoidModal] = useState(false)
    const [voidReason, setVoidReason] = useState('')
    const [voidLoading, setVoidLoading] = useState(false)

    // Refund States
    const [showRefundModal, setShowRefundModal] = useState(false)
    const [refundReason, setRefundReason] = useState('')
    const [refundLoading, setRefundLoading] = useState(false)
    const [refundQuantities, setRefundQuantities] = useState<Record<number, number>>({})

    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 20
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')

    useEffect(() => {
        fetchTransactions()
    }, [statusFilter, startDate, endDate])

    const fetchTransactions = async () => {
        try {
            const params = new URLSearchParams()
            if (statusFilter !== 'ALL') params.append('status', statusFilter)
            if (startDate) params.append('startDate', startDate)
            if (endDate) params.append('endDate', endDate)

            const response = await apiClient.get(`/transactions?${params.toString()}`)
            const data = response.data

            if (Array.isArray(data)) {
                setTransactions(data)
            } else if (data && Array.isArray(data.data)) {
                setTransactions(data.data)
            } else {
                console.warn('Unexpected transactions response format:', data)
                setTransactions([])
            }
        } catch (error) {
            console.error('Error fetching transactions:', error)
            setTransactions([])
        } finally {
            setLoading(false)
        }
    }

    const handleExport = async () => {
        try {
            const params = new URLSearchParams()
            if (statusFilter !== 'ALL') params.append('status', statusFilter)
            if (startDate) params.append('startDate', startDate)
            if (endDate) params.append('endDate', endDate)
            params.append('limit', '1000')

            const response = await apiClient.get(`/transactions?${params.toString()}`)
            const responseData = response.data
            let data: Transaction[] = []

            if (Array.isArray(responseData)) {
                data = responseData
            } else if (responseData && Array.isArray(responseData.data)) {
                data = responseData.data
            }

            if (data.length === 0) {
                toast.error('No data to export')
                return
            }

            const headers = ['Transaction No', 'Date', 'Customer', 'Cashier', 'Total', 'Payment', 'Status']
            const csvRows = [headers.join(',')]

            for (const row of data as Transaction[]) {
                csvRows.push([
                    row.transactionNo,
                    new Date(row.createdAt).toISOString().split('T')[0],
                    `"${row.customer?.name || 'Walk-in'}"`,
                    `"${row.cashier.name}"`,
                    row.total,
                    row.payment.method,
                    row.status
                ].join(','))
            }

            const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n')
            const encodedUri = encodeURI(csvContent)
            const link = document.createElement('a')
            link.setAttribute('href', encodedUri)
            link.setAttribute('download', `transactions_export_${new Date().toISOString().split('T')[0]}.csv`)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

            toast.success('Export successful')
        } catch (error) {
            console.error('Export error:', error)
            toast.error('Failed to export data')
        }
    }

    // --- Void Handling ---
    const handleVoidTransaction = async () => {
        if (!selectedTransaction) return
        try {
            setVoidLoading(true)
            await apiClient.post(`/transactions/${selectedTransaction.id}/void`, {
                reason: voidReason
            })
            toast.success('Transaction voided successfully')
            setShowVoidModal(false)
            setSelectedTransaction(null)
            setVoidReason('')
            fetchTransactions()
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to void transaction')
        } finally {
            setVoidLoading(false)
        }
    }

    // --- Refund Handling ---
    const openRefundModal = (txn: Transaction) => {
        setSelectedTransaction(txn)
        setRefundReason('')
        setRefundQuantities({}) // Reset
        setShowRefundModal(true)
    }

    const handleRefundSubmit = async () => {
        if (!selectedTransaction) return

        // Prepare items
        const itemsToRefund = Object.entries(refundQuantities)
            .filter(([_, qty]) => qty > 0)
            .map(([productId, quantity]) => ({
                productId: Number(productId),
                quantity
            }))

        if (itemsToRefund.length === 0) {
            toast.error('Please select at least one item to refund')
            return
        }

        try {
            setRefundLoading(true)
            await apiClient.post(`/transactions/${selectedTransaction.id}/refund`, {
                reason: refundReason,
                items: itemsToRefund
            })

            toast.success('Refund processed successfully')
            setShowRefundModal(false)
            setSelectedTransaction(null)
            fetchTransactions()
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to process refund')
        } finally {
            setRefundLoading(false)
        }
    }

    const handleRefundQtyChange = (productId: number, maxQty: number, val: string) => {
        const qty = parseInt(val) || 0
        if (qty < 0) return
        if (qty > maxQty) {
            toast.error(`Cannot refund more than purchased quantity (${maxQty})`)
            return
        }
        setRefundQuantities(prev => ({
            ...prev,
            [productId]: qty
        }))
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'COMPLETED': return 'bg-green-100 text-green-800'
            case 'PENDING': return 'bg-yellow-100 text-yellow-800'
            case 'CANCELLED': return 'bg-red-100 text-red-800'
            case 'VOIDED': return 'bg-gray-100 text-gray-800'
            case 'REFUNDED': return 'bg-gray-100 text-gray-800'
            case 'PARTIALLY_REFUNDED': return 'bg-orange-100 text-orange-800'
            default: return 'bg-gray-100 text-gray-800'
        }
    }

    const filteredTransactions = transactions.filter((txn) =>
        txn.transactionNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        txn.customer?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        txn.cashier.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage)
    const startIndex = (currentPage - 1) * itemsPerPage
    const paginatedTransactions = filteredTransactions.slice(startIndex, startIndex + itemsPerPage)

    const goToPage = (page: number) => {
        setCurrentPage(Math.max(1, Math.min(page, totalPages)))
    }

    // Calculate total refund estimate
    const refundTotalEstimate = selectedTransaction?.items?.reduce((sum, item) => {
        const qty = refundQuantities[item.product?.id] || 0
        return sum + (Number(item.price) * qty)
    }, 0) || 0

    return (
        <div className="pb-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
                    <p className="text-gray-600 mt-2">View and manage all sales records</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-8 flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
                <div className="flex flex-col md:flex-row gap-4 flex-1">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by transaction #, customer, cashier..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-[#313131] transition-all font-medium text-gray-900"
                        />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-3">
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="bg-transparent border-none text-sm font-bold text-gray-700 focus:ring-0 py-2.5"
                        />
                        <span className="text-gray-300 font-bold">-</span>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="bg-transparent border-none text-sm font-bold text-gray-700 focus:ring-0 py-2.5"
                        />
                    </div>

                    <div className="relative min-w-[160px]">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full pl-4 pr-10 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-[#313131] appearance-none text-sm font-bold text-gray-700 cursor-pointer"
                        >
                            <option value="ALL">All Status</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="PENDING">Pending</option>
                            <option value="CANCELLED">Cancelled</option>
                            <option value="REFUNDED">Refunded</option>
                            <option value="PARTIALLY_REFUNDED">Partial Refund</option>
                        </select>
                        <Filter className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                    </div>

                    <button
                        onClick={handleExport}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-bold shadow-lg shadow-emerald-600/10"
                    >
                        <Download size={18} />
                        <span className="hidden sm:inline">Export CSV</span>
                    </button>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Transaction #</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Cashier</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Payment</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {loading ? (
                                <tr><td colSpan={8} className="px-6 py-12 text-center text-gray-500 font-medium">Loading...</td></tr>
                            ) : paginatedTransactions.length === 0 ? (
                                <tr><td colSpan={8} className="px-6 py-12 text-center text-gray-500 font-medium">No transactions found</td></tr>
                            ) : (
                                paginatedTransactions.map((txn) => (
                                    <tr key={txn.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-indigo-600">{txn.transactionNo}</td>
                                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                                            {txn.customer ? (
                                                <div>
                                                    <div className="font-bold">{txn.customer.name}</div>
                                                    <div className="text-gray-500 text-xs font-bold">{txn.customer.phone}</div>
                                                </div>
                                            ) : <span className="text-gray-400 font-bold">Walk-in</span>}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600 font-bold">{txn.cashier?.name || 'N/A'}</td>
                                        <td className="px-6 py-4 font-black text-gray-900">{formatCurrency(Number(txn.total))}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600 capitalize font-bold">{txn.payment?.method?.replace('_', ' ') || txn.paymentMethod?.replace('_', ' ') || 'N/A'}</td>
                                        <td className="px-6 py-4"><span className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full ${getStatusColor(txn.status)}`}>{txn.status}</span></td>
                                        <td className="px-6 py-4 text-sm text-gray-500 font-bold">{formatDateTime(txn.createdAt)}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center gap-2">
                                                <button onClick={() => { setSelectedTransaction(txn); setShowDetailModal(true) }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all" title="View Details">
                                                    <Eye size={18} />
                                                </button>
                                                {(txn.status === 'COMPLETED' || txn.status === 'PARTIALLY_REFUNDED') && (
                                                    <button onClick={() => openRefundModal(txn)} className="p-2 text-orange-600 hover:bg-orange-50 rounded-xl transition-all" title="Refund Items">
                                                        <RotateCcw size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {totalPages > 1 && (
                    <div className="px-8 py-6 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
                        <div className="text-sm text-gray-500 font-bold">Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredTransactions.length)} of {filteredTransactions.length}</div>
                        <div className="flex items-center gap-3">
                            <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} className="px-5 py-2 text-xs font-black uppercase tracking-wider text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 shadow-sm transition-all">Prev</button>
                            <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Page {currentPage} / {totalPages}</span>
                            <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} className="px-5 py-2 text-xs font-black uppercase tracking-wider text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 shadow-sm transition-all">Next</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Refund Modal */}
            {showRefundModal && selectedTransaction && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-8 border-b border-gray-200 bg-orange-600 text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-black">Process Refund</h2>
                                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Transaction #{selectedTransaction.transactionNo}</p>
                            </div>
                            <button onClick={() => setShowRefundModal(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all">
                                <XCircle size={24} />
                            </button>
                        </div>
                        <div className="p-8 overflow-y-auto">
                            <div className="mb-8 p-6 bg-orange-50 border border-orange-100 rounded-[2rem] flex items-start gap-4">
                                <AlertTriangle className="text-orange-600 mt-1" size={24} />
                                <div>
                                    <h3 className="font-black text-orange-800 uppercase tracking-wider mb-1">Select Items</h3>
                                    <p className="text-sm text-orange-700 font-medium">Enter quantities to return. Inventory will be updated automatically.</p>
                                </div>
                            </div>

                            <table className="w-full text-sm text-left mb-8">
                                <thead className="bg-gray-50 text-gray-500 font-black uppercase tracking-widest text-[10px] border-b border-gray-200">
                                    <tr>
                                        <th className="px-4 py-3">Product</th>
                                        <th className="px-4 py-3 text-center">Qty</th>
                                        <th className="px-4 py-3 text-right">Price</th>
                                        <th className="px-4 py-3 w-32 text-center">Refund</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 border-b border-gray-100">
                                    {(selectedTransaction.items || []).map((item) => (
                                        <tr key={item.id} className="group">
                                            <td className="px-4 py-4">
                                                <div className="font-bold text-gray-900">{item.product?.name || 'N/A'}</div>
                                                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{item.product?.sku || 'N/A'}</div>
                                            </td>
                                            <td className="px-4 py-4 text-center text-gray-600 font-bold">{item.quantity}</td>
                                            <td className="px-4 py-4 text-right text-gray-600 font-bold">{formatCurrency(Number(item.price))}</td>
                                            <td className="px-4 py-4">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={item.quantity}
                                                    value={refundQuantities[item.product?.id] ?? ''}
                                                    onChange={(e) => item.product?.id && handleRefundQtyChange(item.product.id, item.quantity, e.target.value)}
                                                    className="w-full text-center px-4 py-3 bg-white border-2 border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all font-black text-gray-900 placeholder:text-gray-300"
                                                    placeholder="0"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div className="flex justify-between items-center mb-10 px-4 py-6 bg-gray-50 rounded-[2rem]">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Estimated Total Refund</span>
                                <span className="font-black text-3xl text-gray-900">{formatCurrency(refundTotalEstimate)}</span>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 ml-2">Internal Notes</label>
                                <textarea
                                    value={refundReason}
                                    onChange={(e) => setRefundReason(e.target.value)}
                                    placeholder="Enter reason for refund..."
                                    rows={3}
                                    className="w-full px-5 py-4 bg-gray-50 border border-transparent rounded-[2rem] focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all font-bold text-gray-900"
                                />
                            </div>
                        </div>
                        <div className="p-8 border-t border-gray-100 bg-gray-50/50 flex gap-4 justify-end">
                            <button onClick={() => setShowRefundModal(false)} className="px-8 py-4 bg-white border border-gray-200 text-gray-500 rounded-3xl font-black hover:bg-gray-50 transition-all">Cancel</button>
                            <button
                                onClick={handleRefundSubmit}
                                disabled={refundLoading || refundTotalEstimate === 0}
                                className="px-10 py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-3xl font-black disabled:opacity-50 transition-all shadow-xl shadow-orange-600/20 flex items-center gap-3"
                            >
                                {refundLoading ? 'Processing...' : 'Confirm Refund'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {showDetailModal && selectedTransaction && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-8 border-b border-gray-100 bg-[#313131] text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-black">Transaction Detail</h2>
                                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Order Summary</p>
                            </div>
                            <button onClick={() => setShowDetailModal(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all">
                                <XCircle size={24} />
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto">
                            <div className="grid grid-cols-2 gap-8 mb-10">
                                <div className="p-6 bg-gray-50 rounded-[2rem]">
                                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Order Info</h3>
                                    <p className="text-xl font-black text-gray-900 mb-1">{selectedTransaction.transactionNo}</p>
                                    <p className="text-xs text-gray-500 font-bold mb-3">{formatDateTime(selectedTransaction.createdAt)}</p>
                                    <span className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full ${getStatusColor(selectedTransaction.status)}`}>
                                        {selectedTransaction.status}
                                    </span>
                                </div>
                                <div className="p-6 bg-gray-50 rounded-[2rem] text-right">
                                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Entity Info</h3>
                                    <p className="text-gray-900 font-black mb-1">{selectedTransaction.customer?.name || 'Walk-in Customer'}</p>
                                    <p className="text-xs text-gray-500 font-bold">Cashier: {selectedTransaction.cashier?.name || 'N/A'}</p>
                                </div>
                            </div>

                            <div className="border border-gray-100 rounded-[2rem] overflow-hidden mb-10">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-gray-50 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                                        <tr>
                                            <th className="px-6 py-4">Product</th>
                                            <th className="px-6 py-4 text-center">Qty</th>
                                            <th className="px-6 py-4 text-right">Price</th>
                                            <th className="px-6 py-4 text-right">Subtotal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {selectedTransaction.items?.map((item: any) => (
                                            <tr key={item.id}>
                                                <td className="px-6 py-5">
                                                    <div className="font-bold text-gray-900 leading-tight">{item.product.name}</div>
                                                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">{item.product.sku}</div>
                                                </td>
                                                <td className="px-6 py-5 text-center text-gray-900 font-bold">{item.quantity}</td>
                                                <td className="px-6 py-5 text-right text-gray-600 font-bold">{formatCurrency(Number(item.price))}</td>
                                                <td className="px-6 py-5 text-right font-black text-gray-900">{formatCurrency(Number(item.subtotal))}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex justify-between items-center px-10 py-8 bg-[#313131] rounded-[2.5rem] text-white">
                                <div>
                                    <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-1">Total Bill</h3>
                                    <p className="text-xs font-bold text-white/60">Paid via <span className="capitalize">{selectedTransaction.payment?.method?.replace('_', ' ') || selectedTransaction.paymentMethod?.replace('_', ' ') || 'N/A'}</span></p>
                                </div>
                                <div className="text-right">
                                    <p className="text-4xl font-black">{formatCurrency(Number(selectedTransaction.total))}</p>
                                </div>
                            </div>

                            {/* Payment Details - Only for CASH */}
                            {(selectedTransaction.payment?.method === 'CASH' || selectedTransaction.paymentMethod === 'CASH') && (() => {
                                let cashReceived, change;
                                try {
                                    if (selectedTransaction.payment?.metadata) {
                                        const metadata = JSON.parse(selectedTransaction.payment.metadata);
                                        cashReceived = parseFloat(metadata.cashReceived);
                                        change = parseFloat(metadata.change);
                                    }
                                } catch (e) {
                                    // Ignore parse errors
                                }

                                if (cashReceived) {
                                    return (
                                        <div className="mt-6 p-6 bg-blue-50 border border-blue-100 rounded-2xl">
                                            <h3 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-4">Cash Payment Details</h3>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-gray-600 font-medium">Total Amount:</span>
                                                    <span className="font-bold text-gray-900">{formatCurrency(Number(selectedTransaction.total))}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-gray-600 font-medium">Cash Received:</span>
                                                    <span className="font-bold text-green-700">{formatCurrency(cashReceived)}</span>
                                                </div>
                                                <div className="flex justify-between border-t border-blue-200 pt-2 mt-2">
                                                    <span className="text-gray-600 font-medium">Change:</span>
                                                    <span className="font-bold text-blue-700">{formatCurrency(change)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                } else {
                                    return (
                                        <div className="mt-6 p-6 bg-gray-50 border border-gray-200 rounded-2xl">
                                            <div className="text-xs text-gray-500 italic">
                                                💡 Cash payment details not available. Print the original receipt from POS for complete information.
                                            </div>
                                        </div>
                                    );
                                }
                            })()}
                        </div>

                        <div className="p-8 border-t border-gray-100 bg-gray-50/50 rounded-b-[2.5rem] flex justify-end gap-4">
                            <button
                                onClick={() => {
                                    const txn = selectedTransaction
                                    
                                    // Parse cash payment metadata
                                    let cashReceived = null
                                    let change = null
                                    if (txn.payment?.method === 'CASH' && txn.payment?.metadata) {
                                        try {
                                            const metadata = JSON.parse(txn.payment.metadata)
                                            cashReceived = parseFloat(metadata.cashReceived)
                                            change = parseFloat(metadata.change)
                                        } catch (e) {
                                            // Ignore parse errors
                                        }
                                    }
                                    
                                    const win = window.open('', '', 'width=300,height=600')
                                    if (win) {
                                        win.document.write(`
                                                <html>
                                                    <head>
                                                        <title>Receipt #${txn.transactionNo}</title>
                                                        <style>
                                                            body { font-family: 'Courier New', monospace; padding: 10px; font-size: 12px; }
                                                            .text-center { text-align: center; }
                                                            .text-right { text-align: right; }
                                                            .flex { display: flex; justify-content: space-between; }
                                                            .bold { font-weight: bold; }
                                                            .divider { border-top: 1px dashed #000; margin: 10px 0; }
                                                            .my-2 { margin: 8px 0; }
                                                        </style>
                                                    </head>
                                                    <body>
                                                        <div class="text-center">
                                                            <h3 style="margin:0">${txn.store?.name || 'MANUT POS STORE'}</h3>
                                                            <p style="margin:5px 0">${txn.store?.address || ''}</p>
                                                            <p style="margin:0">${txn.store?.phone || ''}</p>
                                                            <p style="margin:0">${new Date(txn.createdAt).toLocaleString()}</p>
                                                        </div>
                                                        <div class="divider"></div>
                                                        <div>
                                                            ${(txn.items || []).map((item: any) => `
                                                                <div class="my-2">
                                                                    <div>${item.product?.name || 'N/A'}</div>
                                                                    <div class="flex">
                                                                        <span>${item.quantity} x Rp ${Number(item.price).toLocaleString()}</span>
                                                                        <span>Rp ${Number(item.subtotal).toLocaleString()}</span>
                                                                    </div>
                                                                </div>
                                                            `).join('')}
                                                        </div>
                                                        <div class="divider"></div>
                                                        ${txn.payment?.method === 'CASH' && cashReceived ? `
                                                            <div class="flex">
                                                                <span>TOTAL</span>
                                                                <span class="bold">Rp ${Number(txn.total).toLocaleString()}</span>
                                                            </div>
                                                            <div class="flex" style="margin-top:5px">
                                                                <span>CASH</span>
                                                                <span>Rp ${cashReceived.toLocaleString()}</span>
                                                            </div>
                                                            <div class="flex" style="margin-top:2px">
                                                                <span>CHANGE</span>
                                                                <span>Rp ${change ? change.toLocaleString() : '0'}</span>
                                                            </div>
                                                        ` : `
                                                            <div class="flex">
                                                                <span>TOTAL</span>
                                                                <span class="bold">Rp ${Number(txn.total).toLocaleString()}</span>
                                                            </div>
                                                            <div class="flex" style="margin-top:5px">
                                                                <span>${txn.payment?.method || 'CASH'}</span>
                                                                <span>Rp ${Number(txn.total).toLocaleString()}</span>
                                                            </div>
                                                        `}
                                                        <div class="divider"></div>
                                                        <div class="text-center">
                                                            <p>${txn.store?.receiptFooter || 'Thank you!'}</p>
                                                        </div>
                                                    </body>
                                                </html>
                                            `)
                                        win.document.close()
                                        win.print()
                                    }
                                }}
                                className="flex items-center gap-3 px-8 py-4 bg-[#313131] text-white rounded-3xl font-black hover:bg-[#535353] transition-all shadow-xl shadow-[#313131]/10"
                            >
                                <Printer size={18} />
                                <span>Print Receipt</span>
                            </button>
                            <button
                                onClick={() => setShowDetailModal(false)}
                                className="px-8 py-4 bg-white border border-gray-200 text-gray-500 rounded-3xl font-black hover:bg-gray-50 transition-all font-medium"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
