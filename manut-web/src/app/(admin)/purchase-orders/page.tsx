
'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    Plus,
    Search,
    Filter,
    FileText,
    Truck,
    Calendar,
    ChevronDown,
    X,
    CheckCircle2,
    Store,
    Printer,
    MoreHorizontal,
    Trash2,
    Loader2,
    PoundSterling
} from 'lucide-react'
import { toast } from 'sonner'
import { formatCurrency } from '@/lib/utils'

interface PurchaseOrder {
    id: number
    poNumber: string
    supplier: { name: string, email: string }
    status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED'
    paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID'
    totalAmount: number
    paidAmount: number
    orderDate: string
    items: any[]
}

interface Product {
    id: number
    name: string
    code: string
    price: number
    costPrice: number
    unit: string
}

interface Supplier {
    id: number
    name: string
    items?: any[]
}

export default function PurchaseOrdersPage() {
    const [orders, setOrders] = useState<PurchaseOrder[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')

    // Modal State
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Form Data
    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [products, setProducts] = useState<Product[]>([])

    const [selectedSupplier, setSelectedSupplier] = useState<string>('')
    const [orderItems, setOrderItems] = useState<{ productId: number, quantity: number, costPrice: number }[]>([])
    const [notes, setNotes] = useState('')

    // Payment Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
    const [paymentAmount, setPaymentAmount] = useState('')
    const [paymentMethod, setPaymentMethod] = useState('Transfer')

    useEffect(() => {
        fetchOrders()
        fetchSuppliers()
        fetchProducts()
    }, [])

    const fetchOrders = async () => {
        try {
            const res = await apiClient.get('/purchase-orders')
            if (res.data.success) setOrders(res.data.data)
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    const fetchSuppliers = async () => {
        try {
            const res = await apiClient.get('/suppliers')
            if (res.data.success) setSuppliers(res.data.data)
        } catch (error) { }
    }

    const fetchProducts = async () => {
        try {
            const res = await apiClient.get('/products')
            if (res.data.success) setProducts(res.data.data)
        } catch (error) { }
    }

    const handleAddItem = () => {
        setOrderItems([...orderItems, { productId: 0, quantity: 1, costPrice: 0 }])
    }

    const handleUpdateItem = (index: number, field: string, value: any) => {
        const newItems: any = [...orderItems]
        newItems[index][field] = value

        // Auto fill cost price if product selected
        if (field === 'productId') {
            const product = products.find(p => p.id === Number(value))
            if (product) {
                newItems[index].costPrice = product.costPrice || 0
            }
        }

        setOrderItems(newItems)
    }

    const handleRemoveItem = (index: number) => {
        const newItems = [...orderItems]
        newItems.splice(index, 1)
        setOrderItems(newItems)
    }

    const calculateTotal = () => {
        return orderItems.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0)
    }

    const handleSubmit = async () => {
        if (!selectedSupplier) return toast.error('Pilih supplier terlebih dahulu')
        if (orderItems.length === 0) return toast.error('Tambahkan minimal 1 produk')
        if (orderItems.some(i => i.productId === 0)) return toast.error('Pilih produk untuk semua baris')

        try {
            setIsSubmitting(true)
            await apiClient.post('/purchase-orders', {
                supplierId: selectedSupplier,
                items: orderItems,
                notes
            })
            toast.success('Purchase Order berhasil dibuat!')
            setShowCreateModal(false)
            setOrderItems([])
            setSelectedSupplier('')
            setNotes('')
            fetchOrders()
        } catch (error) {
            toast.error('Gagal membuat PO')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleUpdateStatus = async (id: number, status: string) => {
        if (!confirm(`Ubah status menjadi ${status}?`)) return
        try {
            await apiClient.patch(`/purchase-orders/${id}`, { status })
            toast.success(`Status diperbarui menjadi ${status}`)
            fetchOrders()
        } catch (error) {
            toast.error('Gagal update status')
        }
    }

    const handleOpenPayment = (po: PurchaseOrder) => {
        setSelectedPO(po)
        const remaining = po.totalAmount - Number(po.paidAmount)
        setPaymentAmount(remaining.toString())
        setShowPaymentModal(true)
    }

    const handleSubmitPayment = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedPO) return

        try {
            setIsSubmitting(true)
            await apiClient.post(`/purchase-orders/${selectedPO.id}/pay`, {
                amount: paymentAmount,
                paymentMethod,
                date: new Date()
            })
            toast.success('Pembayaran berhasil dicatat')
            setShowPaymentModal(false)
            fetchOrders()
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Gagal mencatat pembayaran')
        } finally {
            setIsSubmitting(false)
        }
    }

    const filteredOrders = orders.filter(o =>
        (statusFilter === 'ALL' || o.status === statusFilter) &&
        (o.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
            o.supplier.name.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'DRAFT': return 'bg-gray-100 text-gray-600'
            case 'ORDERED': return 'bg-blue-50 text-blue-600'
            case 'RECEIVED': return 'bg-green-50 text-green-600'
            case 'CANCELLED': return 'bg-red-50 text-red-600'
            default: return 'bg-gray-100 text-gray-600'
        }
    }

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Purchase Orders</h1>
                    <p className="text-gray-600 mt-2">Manage your inventory restock orders and supplier payments</p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Create New PO</span>
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
                {['ALL', 'DRAFT', 'ORDERED', 'RECEIVED', 'CANCELLED'].map(status => (
                    <button
                        key={status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-5 py-2 rounded-xl font-bold text-xs transition-all whitespace-nowrap uppercase tracking-widest ${statusFilter === status
                            ? 'bg-[#313131] text-white shadow-lg shadow-gray-200'
                            : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'
                            }`}
                    >
                        {status === 'ALL' ? 'ALL ORDERS' : status}
                    </button>
                ))}
            </div>

            {/* Table or Grid */}
            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-20 text-center">
                        <Loader2 className="animate-spin mx-auto text-purple-600 mb-4" />
                        <p className="text-gray-500 font-bold">Memuat data PO...</p>
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="p-20 text-center">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FileText className="text-gray-300" size={40} />
                        </div>
                        <p className="text-xl font-bold text-gray-900">Belum ada Purchase Order</p>
                        <p className="text-gray-500 mt-2">Buat PO pertama Anda untuk mulai mencatat pembelian.</p>
                    </div>
                ) : (
                    <table className="w-full text-left">
                        <thead className="bg-gray-50/50 border-b border-gray-100">
                            <tr>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest">No. PO</th>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest">Supplier</th>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest">Tanggal</th>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest">Total</th>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest">Status PO</th>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest">Pembayaran</th>
                                <th className="px-8 py-6 text-xs font-black text-gray-500 uppercase tracking-widest text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {filteredOrders.map(po => (
                                <tr key={po.id} className="hover:bg-gray-50/50 transition-colors group">
                                    <td className="px-8 py-6 font-bold text-gray-900">{po.poNumber}</td>
                                    <td className="px-8 py-6">
                                        <div className="font-bold text-gray-900">{po.supplier.name}</div>
                                        <div className="text-xs text-gray-400">{po.supplier.email || '-'}</div>
                                    </td>
                                    <td className="px-8 py-6 text-sm font-medium text-gray-600">
                                        {new Date(po.orderDate).toLocaleDateString('id-ID')}
                                    </td>
                                    <td className="px-8 py-6 font-bold text-gray-900">
                                        {formatCurrency(po.totalAmount)}
                                    </td>
                                    <td className="px-8 py-6">
                                        <span className={`px-3 py-1 rounded-full text-xs font-black ${getStatusColor(po.status)}`}>
                                            {po.status}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6">
                                        <span className={`px-3 py-1 rounded-full text-xs font-black ${po.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                                            po.paymentStatus === 'PARTIAL' ? 'bg-amber-100 text-amber-700' :
                                                'bg-red-100 text-red-700'
                                            }`}>
                                            {po.paymentStatus || 'UNPAID'}
                                        </span>
                                        {po.paymentStatus === 'PARTIAL' && (
                                            <div className="text-xs text-gray-400 mt-1 font-bold">
                                                Sisa: {formatCurrency(po.totalAmount - Number(po.paidAmount))}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {/* Button Bayar */}
                                            {po.status !== 'DRAFT' && po.paymentStatus !== 'PAID' && (
                                                <button
                                                    onClick={() => handleOpenPayment(po)}
                                                    className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors"
                                                    title="Catat Pembayaran"
                                                >
                                                    <PoundSterling size={16} />
                                                </button>
                                            )}

                                            {po.status === 'DRAFT' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(po.id, 'ORDERED')}
                                                    className="px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg text-xs font-bold transition-colors"
                                                >
                                                    Kirim
                                                </button>
                                            )}
                                            {po.status === 'ORDERED' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(po.id, 'RECEIVED')}
                                                    className="px-3 py-1.5 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg text-xs font-bold transition-colors"
                                                >
                                                    Terima Barang
                                                </button>
                                            )}
                                            {(po.status === 'DRAFT' || po.status === 'ORDERED') && (
                                                <button
                                                    onClick={() => handleUpdateStatus(po.id, 'CANCELLED')}
                                                    className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Batalkan"
                                                >
                                                    <X size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Payment Modal */}
            {showPaymentModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-white/20">
                        <div className="p-8 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-xl font-black text-gray-900">Catat Pembayaran</h2>
                            <button onClick={() => setShowPaymentModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                <X size={24} className="text-gray-400" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmitPayment}>
                            <div className="p-8 space-y-6">
                                <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                                    <div className="text-xs text-gray-500 font-black uppercase tracking-widest mb-2">Total Tagihan</div>
                                    <div className="text-3xl font-black text-gray-900">
                                        {selectedPO && formatCurrency(selectedPO.totalAmount)}
                                    </div>
                                    {selectedPO && Number(selectedPO.paidAmount) > 0 && (
                                        <div className="text-sm font-bold text-emerald-600 mt-2 flex items-center gap-1">
                                            <CheckCircle2 size={14} />
                                            Sudah dibayar: {formatCurrency(selectedPO.paidAmount)}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Jumlah Pembayaran</label>
                                    <div className="relative">
                                        <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 font-black text-lg">Rp</span>
                                        <input
                                            required
                                            type="number"
                                            value={paymentAmount}
                                            onChange={(e) => setPaymentAmount(e.target.value)}
                                            className="w-full pl-14 pr-4 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-purple-100 focus:border-purple-600 outline-none font-bold text-xl text-gray-900 shadow-sm"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Metode Pembayaran</label>
                                    <div className="relative">
                                        <select
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                            className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-purple-100 focus:border-purple-600 outline-none font-bold text-gray-900 shadow-sm appearance-none"
                                        >
                                            <option value="Transfer">Transfer Bank</option>
                                            <option value="Cash">Tunai (Cash)</option>
                                            <option value="Credit Card">Kartu Kredit/Debit</option>
                                        </select>
                                        <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full py-4 bg-gray-900 hover:bg-black text-white rounded-2xl font-black shadow-xl shadow-gray-200 transition-all flex items-center justify-center gap-2 mt-4 active:scale-95 uppercase tracking-widest"
                                >
                                    {isSubmitting ? <Loader2 className="animate-spin" /> : 'Simpan Pembayaran'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-8 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-2xl font-black text-gray-900">Buat Purchase Order</h2>
                            <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                <X size={24} className="text-gray-400" />
                            </button>
                        </div>

                        <div className="p-8 overflow-y-auto flex-1">
                            <div className="grid grid-cols-2 gap-6 mb-8">
                                <div>
                                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Pilih Supplier</label>
                                    <div className="relative">
                                        <select
                                            className="w-full p-4 bg-gray-50 border-none rounded-2xl font-bold text-gray-900 outline-none focus:ring-2 focus:ring-purple-500 appearance-none"
                                            value={selectedSupplier}
                                            onChange={(e) => setSelectedSupplier(e.target.value)}
                                        >
                                            <option value="">-- Pilih Supplier --</option>
                                            {suppliers.map(s => (
                                                <option key={s.id} value={s.id}>{s.name}</option>
                                            ))}
                                        </select>
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Catatan</label>
                                    <input
                                        type="text"
                                        value={notes}
                                        onChange={e => setNotes(e.target.value)}
                                        className="w-full p-4 bg-gray-50 border-none rounded-2xl font-medium outline-none focus:ring-2 focus:ring-purple-500"
                                        placeholder="Contoh: Kirim sebelum jam 12 siang"
                                    />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-bold text-gray-900">Item Pesanan</h3>
                                    <button
                                        onClick={handleAddItem}
                                        className="text-sm font-bold text-purple-600 hover:bg-purple-50 px-4 py-2 rounded-xl transition-colors flex items-center gap-2"
                                    >
                                        <Plus size={16} /> Tambah Barang
                                    </button>
                                </div>

                                {orderItems.map((item, idx) => (
                                    <div key={idx} className="flex gap-4 items-start animate-in slide-in-from-left-5 duration-300">
                                        <div className="flex-1">
                                            <select
                                                className="w-full p-3 bg-white border border-gray-200 rounded-xl font-medium text-sm outline-none focus:border-purple-500"
                                                value={item.productId}
                                                onChange={(e) => handleUpdateItem(idx, 'productId', Number(e.target.value))}
                                            >
                                                <option value={0}>Pilih Produk...</option>
                                                {products.map(p => (
                                                    <option key={p.id} value={p.id}>{p.name} ({p.unit || 'pcs'})</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="w-24">
                                            <input
                                                type="number"
                                                min="1"
                                                className="w-full p-3 bg-white border border-gray-200 rounded-xl font-medium text-sm outline-none focus:border-purple-500 text-center"
                                                value={item.quantity}
                                                onChange={(e) => handleUpdateItem(idx, 'quantity', Number(e.target.value))}
                                                placeholder="Qty"
                                            />
                                        </div>
                                        <div className="w-40 relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">Rp</span>
                                            <input
                                                type="number"
                                                className="w-full pl-8 p-3 bg-white border border-gray-200 rounded-xl font-medium text-sm outline-none focus:border-purple-500"
                                                value={item.costPrice}
                                                onChange={(e) => handleUpdateItem(idx, 'costPrice', Number(e.target.value))}
                                                placeholder="Harga Beli"
                                            />
                                        </div>
                                        <div className="w-32 py-3 font-bold text-gray-900 text-right">
                                            {formatCurrency(item.quantity * item.costPrice)}
                                        </div>
                                        <button
                                            onClick={() => handleRemoveItem(idx)}
                                            className="p-3 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                ))}

                                {orderItems.length === 0 && (
                                    <div className="p-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-400 font-medium text-sm">
                                        Belum ada barang yang ditambahkan.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-8 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                            <div>
                                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Total Estimasi</p>
                                <p className="text-3xl font-black text-gray-900">{formatCurrency(calculateTotal())}</p>
                            </div>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-8 py-4 bg-white border border-gray-200 text-gray-700 rounded-2xl font-bold hover:bg-gray-100 transition-all"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleSubmit}
                                    disabled={isSubmitting}
                                    className="px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-black shadow-lg shadow-purple-200 transition-all flex items-center gap-2"
                                >
                                    {isSubmitting && <Loader2 className="animate-spin" />}
                                    Simpan Draft PO
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
