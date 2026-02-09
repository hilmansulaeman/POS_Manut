'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'
import { Plus, Search, X, History, TrendingUp, TrendingDown, Receipt, Shield, ShieldOff, Smartphone, Monitor, Filter, Download } from 'lucide-react'
import { formatCurrency, formatDateTime } from '@/lib/utils'

interface Customer {
    id: number
    phone: string
    email?: string
    name: string
    loyaltyPoints?: {
        points: number
    }
    _count: {
        transactions: number
    }
    createdAt: string
    isBlocked: boolean
}

interface CustomerFormData {
    phone: string
    email: string
    name: string
}

interface CustomerSession {
    id: number
    deviceInfo: string | null
    ipAddress: string | null
    lastActiveAt: string
    createdAt: string
}

export default function CustomersPage() {
    const [customers, setCustomers] = useState<Customer[]>([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [showHistoryModal, setShowHistoryModal] = useState(false)
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
    const [history, setHistory] = useState<any[]>([])
    const [historyLoading, setHistoryLoading] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')

    // Session Management State
    const [showSessionsModal, setShowSessionsModal] = useState(false)
    const [sessions, setSessions] = useState<CustomerSession[]>([])
    const [sessionsLoading, setSessionsLoading] = useState(false)

    const [statusFilter, setStatusFilter] = useState('ALL')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')

    const [formData, setFormData] = useState<CustomerFormData>({
        phone: '',
        email: '',
        name: '',
    })

    useEffect(() => {
        fetchCustomers()
    }, [statusFilter, startDate, endDate])

    const fetchCustomers = async () => {
        try {
            const params = new URLSearchParams()
            if (statusFilter !== 'ALL') params.append('status', statusFilter)
            if (startDate) params.append('startDate', startDate)
            if (endDate) params.append('endDate', endDate)

            const response = await apiClient.get(`/customers?${params.toString()}`)
            const data = response.data

            if (Array.isArray(data)) {
                setCustomers(data)
            } else if (data && Array.isArray(data.data)) {
                setCustomers(data.data)
            } else {
                console.warn('Unexpected customers response format:', data)
                setCustomers([])
            }
        } catch (error) {
            console.error('Error fetching customers:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        try {
            await apiClient.post('/customers', formData)
            setShowModal(false)
            resetForm()
            fetchCustomers()
        } catch (error: any) {
            alert(error.response?.data?.error || 'Error creating customer')
        }
    }

    const resetForm = () => {
        setFormData({
            phone: '',
            email: '',
            name: '',
        })
    }

    const fetchHistory = async (customer: Customer) => {
        try {
            setSelectedCustomer(customer)
            setShowHistoryModal(true)
            setHistoryLoading(true)
            // Endpoint might not exist yet
            const response = await apiClient.get(`/customers/${customer.id}/loyalty`)
            setHistory(response.data.logs || [])
        } catch (error) {
            console.error('Error fetching history:', error)
            setHistory([])
        } finally {
            setHistoryLoading(false)
        }
    }

    const toggleStatus = async (customer: Customer) => {
        if (!confirm(`Are you sure you want to ${customer.isBlocked ? 'unblock' : 'block'} ${customer.name}?`)) return

        try {
            // Endpoint might not exist yet
            await apiClient.patch(`/customers/${customer.id}/status`, {
                isBlocked: !customer.isBlocked
            })
            fetchCustomers()
        } catch (error: any) {
            alert(error.response?.data?.error || 'Failed to update status')
        }
    }

    const fetchSessions = async (customer: Customer) => {
        try {
            setSelectedCustomer(customer)
            setShowSessionsModal(true)
            setSessionsLoading(true)
            // Endpoint might not exist yet
            const response = await apiClient.get(`/customers/${customer.id}/sessions`)
            setSessions(response.data || [])
        } catch (error) {
            console.error('Error fetching sessions:', error)
            setSessions([])
        } finally {
            setSessionsLoading(false)
        }
    }

    const revokeSession = async (sessionId: number) => {
        if (!selectedCustomer) return
        if (!confirm('Are you sure you want to revoke this session? User will be logged out.')) return

        try {
            // Endpoint might not exist yet
            await apiClient.delete(`/customers/${selectedCustomer.id}/sessions/${sessionId}`)
            fetchSessions(selectedCustomer) // Refresh list
        } catch (error: any) {
            alert(error.response?.data?.error || 'Failed to revoke session')
        }
    }

    const handleExport = () => {
        alert('Export CSV functionality not implemented yet for Customers.')
    }

    const filteredCustomers = customers.filter((customer) =>
        customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.phone.includes(searchQuery) ||
        customer.email?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="pb-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
                    <p className="text-gray-600 mt-2">Manage customer database and loyalty points</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Add New Customer</span>
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-8 flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
                <div className="flex flex-col md:flex-row gap-4 flex-1">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by name, phone or email..."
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
                            <option value="ACTIVE">Active Only</option>
                            <option value="BLOCKED">Blocked Only</option>
                        </select>
                        <Filter className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                    </div>

                    <button
                        onClick={handleExport}
                        className="flex items-center justify-center gap-2 px-6 py-3 bg-[#313131] text-white rounded-xl hover:bg-[#535353] transition-all font-bold shadow-lg shadow-[#313131]/10"
                    >
                        <Download size={18} />
                        <span className="hidden sm:inline">Export CSV</span>
                    </button>
                </div>
            </div>

            {/* Customers Table */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Phone</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Loyalty Points</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Transactions</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 font-medium">
                                        Loading customers...
                                    </td>
                                </tr>
                            ) : filteredCustomers.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 font-medium">
                                        No customers found
                                    </td>
                                </tr>
                            ) : (
                                filteredCustomers.map((customer) => (
                                    <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm font-bold text-gray-900">{customer.name}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">{customer.phone}</td>
                                        <td className="px-6 py-4 text-sm text-gray-600">{customer.email || '-'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <button
                                                onClick={() => fetchHistory(customer)}
                                                className="flex items-center gap-2 px-3 py-1 bg-[#313131]/5 text-[#313131] rounded-full font-black text-xs hover:bg-[#313131]/10 transition-colors"
                                            >
                                                {customer.loyaltyPoints?.points || 0} pts
                                                <History size={14} className="opacity-50" />
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-bold">
                                            {customer._count.transactions}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2.5 py-0.5 inline-flex text-xs leading-5 font-black rounded-full uppercase tracking-wider ${customer.isBlocked
                                                ? 'bg-red-100 text-red-700'
                                                : 'bg-emerald-100 text-emerald-700'
                                                }`}>
                                                {customer.isBlocked ? 'Blocked' : 'Active'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex justify-end items-center gap-2">
                                                <button
                                                    onClick={() => fetchSessions(customer)}
                                                    className="text-[#313131] hover:text-black bg-gray-50 p-2 rounded-xl transition-colors border border-gray-100"
                                                    title="View Active Sessions"
                                                >
                                                    <Smartphone size={18} />
                                                </button>
                                                <button
                                                    onClick={() => toggleStatus(customer)}
                                                    className={`${customer.isBlocked ? 'text-emerald-600 bg-emerald-50 border-emerald-100' : 'text-red-500 bg-red-50 border-red-100'} p-2 rounded-xl hover:opacity-80 transition-all border`}
                                                    title={customer.isBlocked ? "Unblock Account" : "Block Account"}
                                                >
                                                    {customer.isBlocked ? <Shield size={18} /> : <ShieldOff size={18} />}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Create Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] max-w-md w-full overflow-hidden shadow-2xl shadow-black/20">
                        <div className="p-8 border-b border-gray-100 bg-[#313131] text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-black">New Customer</h2>
                                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Register customer profile</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all">
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 ml-1 uppercase tracking-wider">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-bold text-gray-900 placeholder:text-gray-400"
                                    placeholder="John Doe"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 ml-1 uppercase tracking-wider">Phone Number</label>
                                <input
                                    type="tel"
                                    required
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-bold text-gray-900 placeholder:text-gray-400"
                                    placeholder="08123456789"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 ml-1 uppercase tracking-wider">Email (Optional)</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-bold text-gray-900 placeholder:text-gray-400"
                                    placeholder="customer@example.com"
                                />
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 px-4 py-4 border border-gray-100 text-gray-500 rounded-3xl hover:bg-gray-50 font-black transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-3 px-8 py-4 bg-[#313131] text-white rounded-3xl hover:bg-[#535353] font-black transition-all shadow-xl shadow-[#313131]/10"
                                >
                                    Register Customer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Loyalty History Modal */}
            {showHistoryModal && selectedCustomer && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-8 border-b border-gray-100 bg-[#313131] text-white flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="bg-white/10 p-3 rounded-2xl">
                                    <History size={24} className="text-white" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black">Points History</h2>
                                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">{selectedCustomer.name}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    setShowHistoryModal(false)
                                    setHistory([])
                                }}
                                className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50">
                            {/* Balance Card */}
                            <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm mb-8 flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Available Points</p>
                                    <h3 className="text-4xl font-black text-gray-900 flex items-baseline gap-2">
                                        {selectedCustomer.loyaltyPoints?.points || 0}
                                        <span className="text-sm font-bold text-[#313131] uppercase tracking-wider">Points</span>
                                    </h3>
                                </div>
                                <div className="bg-gray-50 px-5 py-3 rounded-2xl text-gray-500 font-bold text-xs uppercase tracking-widest">
                                    Since {new Date(selectedCustomer.createdAt).toLocaleDateString()}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] px-2 mb-6 text-center">Activity Log</h4>
                                {historyLoading ? (
                                    <div className="space-y-4">
                                        {[1, 2, 3].map(i => (
                                            <div key={i} className="h-24 bg-white rounded-[2rem] border border-gray-100 animate-pulse" />
                                        ))}
                                    </div>
                                ) : history.length === 0 ? (
                                    <div className="bg-white p-16 rounded-[2rem] border border-dashed border-gray-200 flex flex-col items-center text-center">
                                        <div className="bg-gray-50 p-6 rounded-full mb-6">
                                            <History size={40} className="text-gray-300" />
                                        </div>
                                        <p className="text-gray-900 font-bold text-lg">No point activity yet</p>
                                        <p className="text-gray-400 text-sm mt-1">Activity will appear here after transactions.</p>
                                    </div>
                                ) : (
                                    history.map((log) => (
                                        <div key={log.id} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-start gap-4">
                                                    <div className={`mt-1 p-3 rounded-2xl ${log.delta > 0
                                                        ? 'bg-emerald-50 text-emerald-600'
                                                        : 'bg-red-50 text-red-500'
                                                        }`}>
                                                        {log.delta > 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-gray-900 text-lg leading-tight mb-1">
                                                            {log.reason === 'PURCHASE' ? 'Store Purchase' :
                                                                log.reason === 'REDEMPTION' ? 'Point Redemption' :
                                                                    log.reason === 'PURCHASE_WITH_REDEMPTION' ? 'Mixed Payment' : log.reason}
                                                        </p>
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-xs text-gray-400 font-bold">{formatDateTime(log.createdAt)}</p>
                                                            {log.transaction && (
                                                                <>
                                                                    <span className="w-1 h-1 rounded-full bg-gray-200" />
                                                                    <div className="flex items-center gap-1 text-indigo-600 text-xs font-black uppercase tracking-wider group-hover:underline cursor-pointer">
                                                                        <Receipt size={12} />
                                                                        {log.transaction.transactionNo}
                                                                    </div>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className={`text-2xl font-black ${log.delta > 0 ? 'text-emerald-500' : 'text-red-500'
                                                        }`}>
                                                        {log.delta > 0 ? '+' : ''}{log.delta}
                                                    </p>
                                                    {log.transaction && (
                                                        <p className="text-[10px] font-black text-gray-400 mt-1 uppercase tracking-wider">
                                                            TX: {formatCurrency(Number(log.transaction.total))}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Sessions Modal */}
            {showSessionsModal && selectedCustomer && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-[2.5rem] max-w-lg w-full overflow-hidden shadow-2xl">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div>
                                <h3 className="text-xl font-black text-gray-900">Active Devices</h3>
                                <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mt-1">Logged in sessions</p>
                            </div>
                            <button onClick={() => setShowSessionsModal(false)} className="bg-white p-3 rounded-2xl shadow-sm hover:shadow-md transition-all text-gray-400 hover:text-gray-600 border border-gray-100">
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </div>
                        <div className="p-8 max-h-[60vh] overflow-y-auto space-y-4">
                            {sessionsLoading ? (
                                <div className="text-center py-12 text-gray-400 font-bold">Checking sessions...</div>
                            ) : sessions.length === 0 ? (
                                <div className="text-center py-12 text-gray-400 space-y-4">
                                    <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto">
                                        <Smartphone className="opacity-30" size={32} />
                                    </div>
                                    <p className="font-bold">No active sessions found.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {sessions.map((session) => (
                                        <div key={session.id} className="bg-white border-2 border-gray-50 rounded-[2rem] p-5 flex justify-between items-center group hover:border-indigo-50 transition-all">
                                            <div className="flex items-start gap-4">
                                                <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-600 ring-4 ring-white group-hover:ring-indigo-100 transition-all">
                                                    {session.deviceInfo?.toLowerCase().includes('windows') || session.deviceInfo?.toLowerCase().includes('mac')
                                                        ? <Monitor size={20} />
                                                        : <Smartphone size={20} />
                                                    }
                                                </div>
                                                <div>
                                                    <p className="font-black text-gray-900">{session.deviceInfo || 'Generic Device'}</p>
                                                    <p className="text-xs text-gray-400 font-bold mt-1">IP: {session.ipAddress || 'Unknown'}</p>
                                                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider mt-2 group-hover:text-indigo-600 transition-colors">Active: {formatDateTime(session.lastActiveAt)}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => revokeSession(session.id)}
                                                className="bg-red-50 text-red-500 hover:bg-red-500 hover:text-white px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-sm"
                                            >
                                                Revoke
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="p-6 border-t border-gray-50 bg-gray-50/50">
                            <p className="text-[10px] font-black text-gray-400 text-center uppercase tracking-widest leading-relaxed">
                                Revoking will force logout on the specified device.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
