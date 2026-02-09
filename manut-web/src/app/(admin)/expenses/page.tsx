'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    Plus,
    Search,
    Filter,
    Trash2,
    Calendar,
    DollarSign,
    Loader2,
    Briefcase,
    Wrench,
    Users,
    ShoppingBag,
    Megaphone,
    MoreHorizontal,
    Camera,
    Eye,
    X,
    ImageIcon
} from 'lucide-react'
import { toast } from 'sonner'
import Link from 'next/link'
import Image from 'next/image'

interface Expense {
    id: number
    category: 'OPERATIONAL' | 'SALARY' | 'MAINTENANCE' | 'SUPPLIES' | 'MARKETING' | 'OTHER'
    amount: number
    notes: string | null
    receiptUrl: string | null
    date: string
    user: { name: string }
}

const CATEGORIES = [
    { value: 'OPERATIONAL', label: 'Operasional', icon: Briefcase, color: 'text-blue-600 bg-blue-50' },
    { value: 'SALARY', label: 'Gaji Karyawan', icon: Users, color: 'text-green-600 bg-green-50' },
    { value: 'MAINTENANCE', label: 'Perawatan/Service', icon: Wrench, color: 'text-orange-600 bg-orange-50' },
    { value: 'SUPPLIES', label: 'Pembelian Perlengkapan', icon: ShoppingBag, color: 'text-purple-600 bg-purple-50' },
    { value: 'MARKETING', label: 'Marketing/Iklan', icon: Megaphone, color: 'text-pink-600 bg-pink-50' },
    { value: 'OTHER', label: 'Lain-lain', icon: MoreHorizontal, color: 'text-gray-600 bg-gray-50' }
]

export default function ExpensesPage() {
    const [expenses, setExpenses] = useState<Expense[]>([])
    const [loading, setLoading] = useState(true)
    const [filters, setFilters] = useState({
        category: '',
        startDate: '',
        endDate: ''
    })

    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        category: 'OPERATIONAL',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
        receiptUrl: ''
    })
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [viewingReceipt, setViewingReceipt] = useState<string | null>(null)

    const fetchExpenses = async () => {
        try {
            setLoading(true)
            const params = new URLSearchParams()
            if (filters.category) params.append('category', filters.category)
            if (filters.startDate) params.append('startDate', filters.startDate)
            if (filters.endDate) params.append('endDate', filters.endDate)

            const response = await apiClient.get(`/expenses?${params.toString()}`)
            const data = response.data
            // Handle Wrapped vs List response
            if (Array.isArray(data)) {
                setExpenses(data)
            } else if (data && Array.isArray(data.data)) {
                setExpenses(data.data)
            } else {
                setExpenses([])
            }
        } catch (error) {
            console.error(error)
            toast.error('Gagal memuat data pengeluaran')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchExpenses()
    }, [filters])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsSubmitting(true)
            await apiClient.post('/expenses', {
                ...formData,
                amount: Number(formData.amount)
            })
            toast.success('Pengeluaran berhasil dicatat')
            setIsAddModalOpen(false)
            setFormData({
                category: 'OPERATIONAL',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                notes: '',
                receiptUrl: ''
            })
            setPreviewUrl(null)
            fetchExpenses()
        } catch (error) {
            toast.error('Gagal menyimpan pengeluaran')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Yakin ingin menghapus data ini?')) return
        try {
            await apiClient.delete(`/expenses/${id}`)
            toast.success('Data dihapus')
            fetchExpenses()
        } catch (error) {
            toast.error('Gagal menghapus (Mungkin butuh akses Admin)')
        }
    }

    const totalExpense = expenses.reduce((sum, item) => sum + Number(item.amount), 0)

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
                    <p className="text-gray-600 mt-2">Manage your business expenses</p>
                </div>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Add Expense</span>
                </button>
            </div>

            {/* Summary Card */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 mb-8 max-w-sm shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                        <DollarSign size={24} />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Expenses</p>
                        <h3 className="text-2xl font-black text-gray-900">
                            Rp {totalExpense.toLocaleString('id-ID')}
                        </h3>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4 items-end mb-6">
                <div className="w-[200px]">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Category</label>
                    <select
                        value={filters.category}
                        onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                        className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-bold text-sm"
                    >
                        <option value="">All Categories</option>
                        {CATEGORIES.map(c => (
                            <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                    </select>
                </div>
                <div className="flex gap-4 items-end">
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">From</label>
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                            className="px-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-bold text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">To</label>
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                            className="px-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-bold text-sm"
                        />
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Tanggal</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Kategori</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Keterangan</th>
                            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Input By</th>
                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase">Struk</th>
                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Jumlah</th>
                            <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={6} className="px-6 py-12 text-center"><Loader2 className="animate-spin mx-auto" /></td></tr>
                        ) : expenses.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">Belum ada data pengeluaran.</td></tr>
                        ) : (
                            expenses.map((item) => {
                                const cat = CATEGORIES.find(c => c.value === item.category) || CATEGORIES[5]
                                const Icon = cat.icon
                                return (
                                    <tr key={item.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            {new Date(item.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${cat.color}`}>
                                                <Icon size={14} />
                                                {cat.label}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-900">{item.notes || '-'}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{item.user?.name}</td>
                                        <td className="px-6 py-4 text-center">
                                            {item.receiptUrl ? (
                                                <button
                                                    onClick={() => setViewingReceipt(item.receiptUrl)}
                                                    className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-[#313131] hover:text-white transition-all group"
                                                    title="Lihat Struk"
                                                >
                                                    <Camera size={16} />
                                                </button>
                                            ) : (
                                                <span className="text-gray-300">-</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right text-sm font-bold text-gray-900">
                                            Rp {Number(item.amount).toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button
                                                onClick={() => handleDelete(item.id)}
                                                className="text-red-400 hover:text-red-600 p-1 rounded-md hover:bg-red-50 transition-colors"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal Add */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden shadow-black/10">
                        <div className="p-6 border-b border-gray-100 bg-[#313131] text-white">
                            <h3 className="text-xl font-bold">Add New Expense</h3>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Date</label>
                                <input
                                    type="date"
                                    required
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-bold"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Category</label>
                                <select
                                    value={formData.category}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-bold"
                                >
                                    {CATEGORIES.map(c => (
                                        <option key={c.value} value={c.value}>{c.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Amount (Rp)</label>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    placeholder="e.g. 50000"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-black text-rose-600"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Notes</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    placeholder="e.g. June electricity bill"
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:bg-white transition-all outline-none resize-none h-20 text-sm font-medium"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Upload Bukti / Struk</label>
                                <div className="space-y-3">
                                    {previewUrl && (
                                        <div className="relative w-full h-32 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 group">
                                            <img src={previewUrl} alt="Preview" className="w-full h-full object-contain p-2" />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setPreviewUrl(null)
                                                    setFormData({ ...formData, receiptUrl: '' })
                                                }}
                                                className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    )}
                                    <div className="relative">
                                        <input
                                            type="file"
                                            id="expense-receipt"
                                            className="hidden"
                                            accept="image/*"
                                            onChange={async (e) => {
                                                const file = e.target.files?.[0]
                                                if (!file) return

                                                try {
                                                    const uploadData = new FormData()
                                                    uploadData.append('receipt', file)

                                                    toast.loading('Mengunggah struk...', { id: 'upload' })
                                                    const res = await apiClient.post('/upload/expense-receipt', uploadData, {
                                                        headers: { 'Content-Type': 'multipart/form-data' }
                                                    })

                                                    if (res.data.success) {
                                                        setFormData({ ...formData, receiptUrl: res.data.data.url })
                                                        setPreviewUrl(URL.createObjectURL(file))
                                                        toast.success('Struk terunggah', { id: 'upload' })
                                                    }
                                                } catch (err) {
                                                    toast.error('Gagal mengunggah struk', { id: 'upload' })
                                                }
                                            }}
                                        />
                                        <label
                                            htmlFor="expense-receipt"
                                            className="flex flex-col items-center justify-center w-full py-4 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 hover:border-[#313131] transition-all group"
                                        >
                                            <ImageIcon className="text-gray-400 group-hover:text-[#313131] mb-1" size={24} />
                                            <span className="text-xs font-bold text-gray-500 group-hover:text-[#313131]">Klik untuk upload struk</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 font-bold transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-1 px-4 py-3 bg-[#313131] text-white rounded-xl hover:bg-[#535353] font-bold transition-all disabled:opacity-50 flex justify-center items-center gap-2 shadow-lg shadow-[#313131]/10"
                                >
                                    {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Save Expense'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Receipt Viewer Lightbox */}
            {viewingReceipt && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in zoom-in duration-200">
                    <button
                        onClick={() => setViewingReceipt(null)}
                        className="absolute top-8 right-8 text-white/50 hover:text-white transition-colors"
                    >
                        <X size={32} />
                    </button>
                    <div className="relative w-full max-w-4xl h-[80vh]">
                        <img
                            src={viewingReceipt}
                            alt="Bukti Pengeluaran"
                            className="w-full h-full object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    )
}
