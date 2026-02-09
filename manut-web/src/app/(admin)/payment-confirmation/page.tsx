'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { toast } from 'sonner'
import { Clock, Check, X, Eye, Calendar, User, Phone, DollarSign } from 'lucide-react'
import Image from 'next/image'

interface PendingPayment {
    id: number
    transactionNo: string
    total: number
    createdAt: string
    customer: {
        name: string
        phone: string
    } | null
    items: {
        quantity: number
        price: number
        product: {
            name: string
        }
    }[]
    payment: {
        method: string
        status: string
        metadata: any
    } | null
}

export default function PaymentConfirmationPage() {
    const [pendingPayments, setpendingPayments] = useState<PendingPayment[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedPayment, setSelectedPayment] = useState<PendingPayment | null>(null)
    const [showProofModal, setShowProofModal] = useState(false)
    const [confirming, setConfirming] = useState(false)

    useEffect(() => {
        fetchPendingPayments()
    }, [])

    const fetchPendingPayments = async () => {
        try {
            const response = await apiClient.get('/transactions?status=PENDING&paymentStatus=PENDING')
            const data = response.data

            if (Array.isArray(data)) {
                setpendingPayments(data)
            } else if (data && Array.isArray(data.data)) {
                setpendingPayments(data.data)
            } else {
                setpendingPayments([])
            }
        } catch (error) {
            console.error('Error fetching pending payments:', error)
            toast.error('Failed to load pending payments')
        } finally {
            setLoading(false)
        }
    }

    const handleConfirmPayment = async (transactionId: number, approve: boolean) => {
        try {
            setConfirming(true)

            await apiClient.patch(`/transactions/${transactionId}`, {
                status: approve ? 'COMPLETED' : 'CANCELLED',
                paymentStatus: approve ? 'PAID' : 'FAILED'
            })

            toast.success(approve ? 'Payment approved!' : 'Payment rejected')
            fetchPendingPayments()
            setShowProofModal(false)
            setSelectedPayment(null)

        } catch (error: any) {
            console.error('Confirm payment error:', error)
            toast.error(error.response?.data?.error || 'Failed to process payment')
        } finally {
            setConfirming(false)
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
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Payment Confirmation</h1>
                <p className="text-gray-600 mt-2">Review and approve customer payment proofs</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="bg-amber-50 p-3 rounded-xl text-amber-600">
                            <Clock size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pending Payments</p>
                            <p className="text-2xl font-black text-gray-900">{pendingPayments.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600">
                            <DollarSign size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Value</p>
                            <p className="text-2xl font-black text-gray-900">
                                {formatCurrency(pendingPayments.reduce((sum, p) => sum + Number(p.total), 0))}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="bg-indigo-50 p-3 rounded-xl text-indigo-600">
                            <User size={24} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Uniques Customers</p>
                            <p className="text-2xl font-black text-gray-900">
                                {new Set(pendingPayments.map(p => p.customer?.phone)).size}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pending Payments List */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {pendingPayments.length === 0 ? (
                    <div className="p-20 text-center space-y-4">
                        <div className="bg-emerald-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto">
                            <Check className="text-emerald-600" size={40} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 font-black">All caught up!</h3>
                        <p className="text-gray-500 max-w-xs mx-auto">No pending payments need your attention at the moment.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {pendingPayments.map((payment) => (
                            <div key={payment.id} className="p-8 hover:bg-gray-50/50 transition-colors group">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-4">
                                            <h3 className="text-xl font-black text-gray-900 tracking-tight">
                                                {payment.transactionNo}
                                            </h3>
                                            <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                                                Waiting Approval
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm text-gray-600 mb-6">
                                            <div className="space-y-1">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                                    <User size={12} className="text-gray-400" /> Customer
                                                </p>
                                                <p className="font-bold text-gray-900 truncate">{payment.customer?.name || 'Walk-in Guest'}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                                    <Phone size={12} className="text-gray-400" /> Phone
                                                </p>
                                                <p className="font-bold text-gray-900">{payment.customer?.phone || '-'}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                                    <Calendar size={12} className="text-gray-400" /> Date
                                                </p>
                                                <p className="font-bold text-gray-900">{formatDate(payment.createdAt)}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                                    <DollarSign size={12} className="text-gray-400" /> Amount
                                                </p>
                                                <p className="font-black text-[#313131] text-lg">
                                                    {formatCurrency(Number(payment.total))}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Order Details:</p>
                                            <div className="flex flex-wrap gap-x-6 gap-y-2">
                                                {payment.items.map((item, idx) => (
                                                    <p key={idx} className="text-sm font-bold text-gray-700">
                                                        <span className="text-indigo-600">{item.quantity}x</span> {item.product.name}
                                                    </p>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-3 ml-12 shrink-0">
                                        <button
                                            onClick={() => {
                                                setSelectedPayment(payment)
                                                setShowProofModal(true)
                                            }}
                                            className="px-6 py-3 bg-[#313131] text-white rounded-xl font-black text-xs hover:bg-[#535353] transition-all flex items-center justify-center gap-2 shadow-lg shadow-gray-200"
                                        >
                                            <Eye size={16} />
                                            View Proof
                                        </button>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleConfirmPayment(payment.id, true)}
                                                disabled={confirming}
                                                className="flex-1 px-4 py-3 bg-white border border-emerald-200 text-emerald-600 rounded-xl font-black text-xs hover:bg-emerald-50 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                                            >
                                                <Check size={16} />
                                                Approve
                                            </button>
                                            <button
                                                onClick={() => handleConfirmPayment(payment.id, false)}
                                                disabled={confirming}
                                                className="flex-1 px-4 py-3 bg-white border border-red-200 text-red-600 rounded-xl font-black text-xs hover:bg-red-50 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                                            >
                                                <X size={16} />
                                                Reject
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Proof Modal */}
            {showProofModal && selectedPayment && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] max-w-2xl w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="bg-[#313131] text-white px-8 py-6 flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-black tracking-tight">Payment Verification</h2>
                                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">Order {selectedPayment.transactionNo}</p>
                            </div>
                            <button
                                onClick={() => {
                                    setShowProofModal(false)
                                    setSelectedPayment(null)
                                }}
                                className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-8">
                            <div className="grid grid-cols-2 gap-6 mb-8">
                                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Customer</p>
                                    <p className="text-lg font-black text-gray-900 truncate">{selectedPayment.customer?.name || 'Walk-in Guest'}</p>
                                    <p className="text-sm font-bold text-gray-500 truncate mt-1">{selectedPayment.customer?.phone || '-'}</p>
                                </div>
                                <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Amount</p>
                                    <p className="text-2xl font-black text-[#313131]">
                                        {formatCurrency(Number(selectedPayment.total))}
                                    </p>
                                </div>
                            </div>

                            <div className="relative group">
                                {selectedPayment.payment?.metadata?.proofUrl ? (
                                    <div className="rounded-[2rem] overflow-hidden border-4 border-gray-50 shadow-inner bg-gray-100 flex items-center justify-center min-h-[300px]">
                                        <Image
                                            src={selectedPayment.payment.metadata.proofUrl}
                                            alt="Payment Proof"
                                            width={800}
                                            height={1000}
                                            className="w-full h-auto object-contain max-h-[500px]"
                                        />
                                    </div>
                                ) : (
                                    <div className="rounded-[2rem] border-4 border-dashed border-gray-100 p-20 text-center space-y-4">
                                        <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto text-gray-300">
                                            <Eye size={40} />
                                        </div>
                                        <div>
                                            <p className="text-xl font-black text-gray-900">No Receipt Image</p>
                                            <p className="text-gray-500 font-medium">This customer selected manual payment at counter.</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-4 mt-8 pt-8 border-t border-gray-50">
                                <button
                                    onClick={() => handleConfirmPayment(selectedPayment.id, true)}
                                    disabled={confirming}
                                    className="flex-1 bg-[#313131] text-white py-5 rounded-2xl font-black text-lg hover:bg-[#535353] disabled:opacity-50 transition-all shadow-xl shadow-gray-200"
                                >
                                    {confirming ? 'Processing...' : 'Approve Payment'}
                                </button>
                                <button
                                    onClick={() => handleConfirmPayment(selectedPayment.id, false)}
                                    disabled={confirming}
                                    className="flex-1 bg-white border-2 border-red-100 text-red-600 py-5 rounded-2xl font-black text-lg hover:bg-red-50 disabled:opacity-50 transition-all"
                                >
                                    {confirming ? 'Processing...' : 'Reject'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
