'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { toast } from 'sonner'
import { Search, Plus, ArrowLeft, AlertCircle, DollarSign, Calendar, User } from 'lucide-react'

interface Refund {
    id: number
    transactionId: number
    totalAmount: number
    reason: string | null
    createdAt: string
    transaction: {
        transactionNo: string
        customer: { name: string } | null
    }
    createdByUser: {
        name: string
    }
    items: {
        id: number
        quantity: number
        amount: number
        product: {
            name: string
        }
    }[]
}

interface Transaction {
    id: number
    transactionNo: string
    total: number
    createdAt: string
    customer: { name: string } | null
    items: {
        id: number
        productId: number
        quantity: number
        price: number
        subtotal: number
        product: {
            name: string
        }
    }[]
}

export default function RefundsPage() {
    const [refunds, setRefunds] = useState<Refund[]>([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
    const [selectedItems, setSelectedItems] = useState<{ productId: number, quantity: number, amount: number }[]>([])
    const [refundReason, setRefundReason] = useState('')
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        fetchRefunds()
    }, [])

    const fetchRefunds = async () => {
        try {
            const response = await apiClient.get('/refunds')
            const data = response.data
            // Handle Wrapped vs List response
            if (Array.isArray(data)) {
                setRefunds(data)
            } else if (data && Array.isArray(data.data)) {
                setRefunds(data.data)
            } else {
                setRefunds([])
            }
        } catch (error) {
            console.error('Error fetching refunds:', error)
            toast.error('Failed to load refunds')
        } finally {
            setLoading(false)
        }
    }

    const searchTransactions = async () => {
        if (!searchQuery.trim()) {
            toast.error('Please enter transaction number')
            return
        }

        try {
            const response = await apiClient.get(`/transactions?search=${searchQuery}`)
            const data = response.data
            let results: Transaction[] = []

            if (Array.isArray(data)) {
                results = data
            } else if (data && Array.isArray(data.data)) {
                results = data.data
            }

            if (results.length === 0) {
                toast.error('No transaction found')
                setTransactions([])
            } else {
                setTransactions(results)
            }
        } catch (error) {
            console.error('Error searching transactions:', error)
            toast.error('Failed to search transactions')
            setTransactions([])
        }
    }

    const handleSelectTransaction = (transaction: Transaction) => {
        setSelectedTransaction(transaction)
        setSelectedItems([])
        setTransactions([])
        setSearchQuery('')
    }

    const toggleItemSelection = (item: Transaction['items'][0]) => {
        setSelectedItems(prev => {
            const existing = prev.find(i => i.productId === item.productId)
            if (existing) {
                return prev.filter(i => i.productId !== item.productId)
            } else {
                return [...prev, {
                    productId: item.productId,
                    quantity: item.quantity,
                    amount: Number(item.subtotal)
                }]
            }
        })
    }

    const updateItemQuantity = (productId: number, newQuantity: number, maxQuantity: number) => {
        if (newQuantity < 1 || newQuantity > maxQuantity) return

        setSelectedItems(prev => prev.map(item => {
            if (item.productId === productId) {
                const originalItem = selectedTransaction?.items.find(i => i.productId === productId)
                const pricePerUnit = originalItem ? Number(originalItem.price) : 0
                return {
                    ...item,
                    quantity: newQuantity,
                    amount: pricePerUnit * newQuantity
                }
            }
            return item
        }))
    }

    const handleSubmitRefund = async () => {
        if (!selectedTransaction) return
        if (selectedItems.length === 0) {
            toast.error('Please select at least one item to refund')
            return
        }

        const totalAmount = selectedItems.reduce((sum, item) => sum + item.amount, 0)

        try {
            setSubmitting(true)
            await apiClient.post('/refunds', {
                transactionId: selectedTransaction.id,
                items: selectedItems,
                totalAmount,
                reason: refundReason || 'Customer request'
            })

            toast.success('Refund processed successfully')
            setShowModal(false)
            setSelectedTransaction(null)
            setSelectedItems([])
            setRefundReason('')
            fetchRefunds()
        } catch (error: any) {
            console.error('Error processing refund:', error)
            toast.error(error.response?.data?.error || 'Failed to process refund')
        } finally {
            setSubmitting(false)
        }
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount)
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short'
        })
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#313131]"></div>
            </div>
        )
    }

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Refund / Return</h1>
                    <p className="text-gray-600 mt-2">Manage product returns and refunds</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Process Refund</span>
                </button>
            </div>

            {/* Refunds List */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">ID</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Transaction</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Customer</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Items</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Amount</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Reason</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Processed By</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {refunds.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                        <AlertCircle className="mx-auto mb-2" size={48} />
                                        No refunds yet
                                    </td>
                                </tr>
                            ) : (
                                refunds.map((refund) => (
                                    <tr key={refund.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 text-sm font-bold text-gray-900">#{refund.id}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{refund.transaction.transactionNo}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {refund.transaction.customer?.name || 'Guest'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {refund.items.length} item(s)
                                        </td>
                                        <td className="px-6 py-4 text-sm font-bold text-red-600">
                                            {formatCurrency(Number(refund.totalAmount))}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {refund.reason || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {refund.createdByUser.name}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {formatDate(refund.createdAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Refund Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-[#313131] text-white px-6 py-4 flex justify-between items-center">
                            <h2 className="text-xl font-bold">Process Refund</h2>
                            <button
                                onClick={() => {
                                    setShowModal(false)
                                    setSelectedTransaction(null)
                                    setSelectedItems([])
                                    setTransactions([])
                                    setSearchQuery('')
                                    setRefundReason('')
                                }}
                                className="text-white hover:bg-white/20 p-2 rounded-lg"
                            >
                                ×
                            </button>
                        </div>

                        <div className="p-6">
                            {!selectedTransaction ? (
                                /* Search Transaction */
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">
                                        Search Transaction
                                    </label>
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                            <input
                                                type="text"
                                                placeholder="Enter transaction number..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && searchTransactions()}
                                                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#313131] force-visible-input bg-gray-50"
                                            />
                                        </div>
                                        <button
                                            onClick={searchTransactions}
                                            className="bg-[#313131] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#535353] transition-all"
                                        >
                                            Search
                                        </button>
                                    </div>

                                    {/* Search Results */}
                                    {transactions.length > 0 && (
                                        <div className="mt-4 space-y-2">
                                            {transactions.map((transaction) => (
                                                <button
                                                    key={transaction.id}
                                                    onClick={() => handleSelectTransaction(transaction)}
                                                    className="w-full p-4 border border-gray-200 rounded-lg hover:border-[#313131] hover:bg-gray-50 text-left transition-all"
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <p className="font-bold text-gray-900">{transaction.transactionNo}</p>
                                                            <p className="text-sm text-gray-600">
                                                                {transaction.customer?.name || 'Guest'} • {transaction.items.length} items
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="font-bold text-gray-900">{formatCurrency(Number(transaction.total))}</p>
                                                            <p className="text-xs text-gray-500">{formatDate(transaction.createdAt)}</p>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                /* Refund Form */
                                <div className="space-y-6">
                                    {/* Back Button */}
                                    <button
                                        onClick={() => {
                                            setSelectedTransaction(null)
                                            setSelectedItems([])
                                        }}
                                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                                    >
                                        <ArrowLeft size={16} />
                                        Back to search
                                    </button>

                                    {/* Transaction Info */}
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-600 mb-1">Transaction</p>
                                        <p className="font-bold text-lg">{selectedTransaction.transactionNo}</p>
                                        <p className="text-sm text-gray-600 mt-2">
                                            {selectedTransaction.customer?.name || 'Guest'} • {formatDate(selectedTransaction.createdAt)}
                                        </p>
                                    </div>

                                    {/* Select Items */}
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">
                                            Select Items to Refund
                                        </label>
                                        <div className="border border-gray-200 rounded-lg divide-y">
                                            {selectedTransaction.items.map((item) => {
                                                const isSelected = selectedItems.some(i => i.productId === item.productId)
                                                const selectedItem = selectedItems.find(i => i.productId === item.productId)

                                                return (
                                                    <div key={item.id} className={`p-4 ${isSelected ? 'bg-blue-50' : 'bg-white'}`}>
                                                        <div className="flex items-start gap-3">
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                onChange={() => toggleItemSelection(item)}
                                                                className="mt-1"
                                                            />
                                                            <div className="flex-1">
                                                                <p className="font-medium text-gray-900">{item.product.name}</p>
                                                                <p className="text-sm text-gray-600">
                                                                    {formatCurrency(Number(item.price))} × {item.quantity} = {formatCurrency(Number(item.subtotal))}
                                                                </p>
                                                                {isSelected && selectedItem && (
                                                                    <div className="mt-2 flex items-center gap-2">
                                                                        <label className="text-sm text-gray-600">Qty to refund:</label>
                                                                        <input
                                                                            type="number"
                                                                            min="1"
                                                                            max={item.quantity}
                                                                            value={selectedItem.quantity}
                                                                            onChange={(e) => updateItemQuantity(
                                                                                item.productId,
                                                                                parseInt(e.target.value),
                                                                                item.quantity
                                                                            )}
                                                                            className="w-20 px-2 py-1 border border-gray-300 rounded force-visible-input"
                                                                        />
                                                                        <span className="text-sm text-gray-500">/ {item.quantity}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>

                                    {/* Reason */}
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">
                                            Refund Reason (Optional)
                                        </label>
                                        <textarea
                                            value={refundReason}
                                            onChange={(e) => setRefundReason(e.target.value)}
                                            placeholder="e.g., Product defect, Size issue, Customer changed mind..."
                                            rows={3}
                                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#313131] focus:bg-white transition-all outline-none"
                                        />
                                    </div>

                                    {/* Total */}
                                    {selectedItems.length > 0 && (
                                        <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                                            <div className="flex justify-between items-center">
                                                <span className="font-bold text-gray-900">Total Refund Amount:</span>
                                                <span className="text-2xl font-bold text-red-600">
                                                    {formatCurrency(selectedItems.reduce((sum, item) => sum + item.amount, 0))}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Submit Button */}
                                    <button
                                        onClick={handleSubmitRefund}
                                        disabled={selectedItems.length === 0 || submitting}
                                        className="w-full bg-[#313131] text-white py-4 rounded-xl font-black text-lg hover:bg-[#535353] disabled:bg-gray-200 disabled:cursor-not-allowed transition-all shadow-xl shadow-gray-200"
                                    >
                                        {submitting ? 'Processing...' : 'Process Refund'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
