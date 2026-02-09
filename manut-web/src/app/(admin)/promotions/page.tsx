'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    Plus,
    Search,
    Ticket,
    Calendar,
    Tag,
    Percent,
    ShoppingBag,
    Trash2,
    Loader2,
    Settings2,
    CheckCircle2,
    XCircle,
    Clock,
    ChevronRight,
    ArrowRight
} from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'

interface Product {
    id: number
    name: string
    sku: string
}

interface Promotion {
    id: number
    name: string
    code: string | null
    type: 'VOUCHER' | 'AUTOMATIC_TOTAL' | 'BOGO' | 'PRODUCT_DISCOUNT'
    description: string | null
    minPurchase: string | null
    startDate: string
    endDate: string
    isActive: boolean
    discountValue: string
    discountType: 'FIXED' | 'PERCENTAGE'
    maxDiscount: string | null
    buyQuantity: number | null
    getQuantity: number | null
    products: Product[]
}

export default function PromotionsPage() {
    const [promotions, setPromotions] = useState<Promotion[]>([])
    const [loading, setLoading] = useState(true)
    const [isAddModalOpen, setIsAddModalOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Form States
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        type: 'AUTOMATIC_TOTAL',
        description: '',
        minPurchase: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
        discountValue: '',
        discountType: 'PERCENTAGE',
        maxDiscount: '',
        buyQuantity: '',
        getQuantity: '',
        productIds: [] as number[]
    })

    const [availableProducts, setAvailableProducts] = useState<Product[]>([])
    const [searchProduct, setSearchProduct] = useState('')

    const fetchPromotions = async () => {
        try {
            setLoading(true)
            const res = await apiClient.get('/promotions')
            console.log('📥 Fetched promotions:', res.data)
            
            // Try different response structures
            const promoData = res.data?.data || res.data?.success ? res.data.data : res.data
            if (Array.isArray(promoData)) {
                setPromotions(promoData)
            } else {
                console.warn('Unexpected promotions response format:', res.data)
                setPromotions([])
            }
        } catch (error) {
            console.error('Error fetching promotions:', error)
            toast.error('Gagal memuat data promosi')
        } finally {
            setLoading(false)
        }
    }

    const fetchProducts = async () => {
        try {
            const res = await apiClient.get('/products?isActive=true')
            if (res.data.success) {
                setAvailableProducts(res.data.data)
            }
        } catch (error) {
            console.error(error)
        }
    }

    useEffect(() => {
        fetchPromotions()
        fetchProducts()
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsSubmitting(true)
            const submitData: any = {
                name: formData.name,
                type: formData.type,
                description: formData.description,
                discountType: formData.discountType,
                discountValue: Number(formData.discountValue),
                startDate: formData.startDate ? `${formData.startDate}T00:00:00` : null,
                endDate: formData.endDate ? `${formData.endDate}T23:59:59` : null,
                minPurchase: formData.minPurchase ? Number(formData.minPurchase) : null,
                maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : null,
                buyQuantity: formData.buyQuantity ? Number(formData.buyQuantity) : null,
                getQuantity: formData.getQuantity ? Number(formData.getQuantity) : null,
                productIds: formData.productIds,
            }
            
            // Only include code for VOUCHER type
            if (formData.type === 'VOUCHER' && formData.code) {
                submitData.code = formData.code
            }
            
            await apiClient.post('/promotions', submitData)
            toast.success('Promosi berhasil dibuat')
            setIsAddModalOpen(false)
            // Small delay to ensure backend processing
            setTimeout(() => fetchPromotions(), 500)
            // Reset form
            setFormData({
                name: '', code: '', type: 'AUTOMATIC_TOTAL', description: '',
                minPurchase: '', startDate: new Date().toISOString().split('T')[0],
                endDate: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
                discountValue: '', discountType: 'PERCENTAGE', maxDiscount: '',
                buyQuantity: '', getQuantity: '', productIds: []
            })
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Gagal membuat promosi')
        } finally {
            setIsSubmitting(false)
        }
    }

    const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null)
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus promosi ini?')) return
        try {
            await apiClient.delete(`/promotions/${id}`)
            toast.success('Promosi berhasil dihapus')
            setTimeout(() => {
                setIsDetailModalOpen(false)
                fetchPromotions()
            }, 300)
        } catch (error) {
            toast.error('Gagal menghapus promosi')
        }
    }

    const getStatus = (promo: Promotion) => {
        const now = new Date()
        const start = new Date(promo.startDate)
        const end = new Date(promo.endDate)

        if (!promo.isActive) return { label: 'Non-aktif', color: 'bg-gray-100 text-gray-600', icon: XCircle }
        if (now < start) return { label: 'Terjadwal', color: 'bg-blue-100 text-blue-600', icon: Clock }
        if (now > end) return { label: 'Kedaluwarsa', color: 'bg-red-100 text-red-600', icon: XCircle }
        return { label: 'Aktif', color: 'bg-emerald-100 text-emerald-600', icon: CheckCircle2 }
    }

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Promotions & Vouchers</h1>
                    <p className="text-gray-600 mt-2">Increase sales with attractive discounts</p>
                </div>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Create New Promo</span>
                </button>
            </div>

            {/* Empty State */}
            {!loading && promotions.length === 0 && (
                <div className="bg-white border border-gray-100 rounded-[2rem] p-20 text-center space-y-4 shadow-sm">
                    <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto text-gray-300">
                        <Ticket size={40} />
                    </div>
                    <h3 className="text-xl font-black text-gray-900">No promotions yet</h3>
                    <p className="text-gray-500 max-w-sm mx-auto font-medium">Start creating your first promotion to attract more customers!</p>
                </div>
            )}

            {/* Promo Grid */}
            {!loading && promotions.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {promotions.map((promo) => {
                        const status = getStatus(promo)
                        const StatusIcon = status.icon
                        return (
                            <div key={promo.id} className="bg-white rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden flex flex-col">
                                <div className="p-8 flex-1 space-y-6">
                                    <div className="flex justify-between items-start">
                                        <div className={`p-4 rounded-2xl ${promo.type === 'BOGO' ? 'bg-orange-50 text-orange-600' :
                                            promo.type === 'VOUCHER' ? 'bg-purple-50 text-purple-600' :
                                                'bg-[#313131] text-white'
                                            }`}>
                                            {promo.type === 'BOGO' ? <ShoppingBag size={24} /> :
                                                promo.type === 'VOUCHER' ? <Ticket size={24} /> :
                                                    <Percent size={24} />}
                                        </div>
                                        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${status.color}`}>
                                            <StatusIcon size={12} />
                                            {status.label}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-xl font-black text-gray-900 line-clamp-1 tracking-tight">{promo.name}</h3>
                                        <p className="text-sm text-gray-500 line-clamp-2 mt-2 font-medium leading-relaxed">{promo.description || 'No description provided'}</p>
                                    </div>

                                    <div className="flex items-center gap-4 py-4 border-y border-gray-50">
                                        <div className="flex-1">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Discount</p>
                                            <p className="text-lg font-black text-[#313131]">
                                                {promo.discountType === 'PERCENTAGE' ? `${promo.discountValue}%` : `Rp ${Number(promo.discountValue).toLocaleString()}`}
                                                {promo.type === 'BOGO' && <span className="text-xs ml-1 text-gray-400 font-bold">/ BOGO</span>}
                                            </p>
                                        </div>
                                        {promo.code && (
                                            <div className="flex-1 border-l border-gray-100 pl-4">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Code</p>
                                                <p className="text-sm font-black text-[#313131] bg-gray-50 px-2 py-1 rounded-lg border border-gray-100 inline-block font-mono">
                                                    {promo.code}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3 text-xs font-bold text-gray-500">
                                            <div className="w-6 h-6 rounded-full bg-gray-50 flex items-center justify-center shrink-0">
                                                <Calendar size={12} className="text-gray-400" />
                                            </div>
                                            {new Date(promo.startDate).toLocaleDateString('id-ID')} - {new Date(promo.endDate).toLocaleDateString('id-ID')}
                                        </div>
                                        {promo.minPurchase && (
                                            <div className="flex items-center gap-3 text-xs font-bold text-gray-500">
                                                <div className="w-6 h-6 rounded-full bg-gray-50 flex items-center justify-center shrink-0">
                                                    <ShoppingBag size={12} className="text-gray-400" />
                                                </div>
                                                Min. Spend: Rp {Number(promo.minPurchase).toLocaleString()}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="p-6 bg-gray-50/50 flex justify-between items-center border-t border-gray-100">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                        {promo.products && promo.products.length > 0 ? `${promo.products.length} Products` : 'All Products'}
                                    </span>
                                    <button
                                        onClick={() => {
                                            setSelectedPromotion(promo)
                                            setIsDetailModalOpen(true)
                                        }}
                                        className="flex items-center gap-2 text-[#313131] font-black text-xs hover:translate-x-1 transition-all"
                                    >
                                        View Details <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {loading && (
                <div className="flex justify-center py-20">
                    <Loader2 className="animate-spin text-[#313131]" size={48} />
                </div>
            )}

            {/* Modal Detail */}
            {isDetailModalOpen && selectedPromotion && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-[#313131] text-white">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white/10 rounded-2xl shadow-sm text-white">
                                    <Ticket size={24} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black">{selectedPromotion.name}</h3>
                                    <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Promotion Details</p>
                                </div>
                            </div>
                            <button onClick={() => setIsDetailModalOpen(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all">
                                <XCircle size={24} className="text-white" />
                            </button>
                        </div>

                        <div className="p-8 space-y-8 overflow-y-auto">
                            {/* Stats/Status Row */}
                            <div className="grid grid-cols-3 gap-4">
                                <div className="p-4 rounded-3xl bg-indigo-50 border border-indigo-100">
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Status</p>
                                    <p className="font-bold text-indigo-700">{getStatus(selectedPromotion).label}</p>
                                </div>
                                <div className="p-4 rounded-3xl bg-emerald-50 border border-emerald-100">
                                    <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Diskon</p>
                                    <p className="font-bold text-emerald-700">
                                        {selectedPromotion.discountType === 'PERCENTAGE' ? `${selectedPromotion.discountValue}%` : `Rp ${Number(selectedPromotion.discountValue).toLocaleString()}`}
                                    </p>
                                </div>
                                <div className="p-4 rounded-3xl bg-purple-50 border border-purple-100">
                                    <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-1">Tipe</p>
                                    <p className="font-bold text-purple-700 text-sm">{selectedPromotion.type.replace('_', ' ')}</p>
                                </div>
                            </div>

                            {/* Rules Section */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest flex items-center gap-2">
                                    <Settings2 size={16} className="text-gray-400" />
                                    Aturan & Ketentuan
                                </h4>
                                <div className="grid grid-cols-2 gap-6 bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                                    <div className="p-6 rounded-3xl bg-gray-50 border border-gray-100">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Period</p>
                                        <p className="text-sm font-black text-gray-900">
                                            {new Date(selectedPromotion.startDate).toLocaleDateString('id-ID', { dateStyle: 'long' })} - {new Date(selectedPromotion.endDate).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                                        </p>
                                    </div>
                                    {selectedPromotion.code && (
                                        <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Voucher Code</p>
                                            <p className="text-sm font-black text-indigo-600 font-mono tracking-wider">{selectedPromotion.code}</p>
                                        </div>
                                    )}
                                    {selectedPromotion.minPurchase && (
                                        <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Min. Spending</p>
                                            <p className="text-sm font-black text-gray-900">Rp {Number(selectedPromotion.minPurchase).toLocaleString()}</p>
                                        </div>
                                    )}
                                    {selectedPromotion.maxDiscount && (
                                        <div className="p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Max. Discount</p>
                                            <p className="text-sm font-black text-gray-900">Rp {Number(selectedPromotion.maxDiscount).toLocaleString()}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Products Section */}
                            <div className="space-y-4">
                                <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest flex items-center gap-2">
                                    <ShoppingBag size={16} className="text-gray-400" />
                                    Produk Terkait
                                </h4>
                                <div className="max-h-60 overflow-y-auto border border-gray-100 rounded-3xl p-2 space-y-1">
                                    {!selectedPromotion.products || selectedPromotion.products.length === 0 ? (
                                        <p className="text-center py-8 text-gray-400 text-sm italic font-medium">Berlaku untuk semua produk</p>
                                    ) : (
                                        selectedPromotion.products.map(p => (
                                            <div key={p.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-2xl transition-colors border border-transparent hover:border-gray-100">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-bold text-xs">
                                                        {p.name.substring(0, 2).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-gray-900">{p.name}</p>
                                                        <p className="text-[10px] text-gray-400 font-mono">{p.sku}</p>
                                                    </div>
                                                </div>
                                                <div className="px-2 py-1 bg-gray-100 rounded-lg text-[10px] font-bold text-gray-500">TERDAFTAR</div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-8 bg-gray-50/50 border-t border-gray-100 flex gap-4">
                            <button
                                onClick={() => handleDelete(selectedPromotion.id)}
                                className="px-6 py-4 bg-white border border-red-100 text-red-600 rounded-3xl hover:bg-red-50 font-black transition-all flex items-center justify-center gap-2 text-sm shadow-sm"
                            >
                                <Trash2 size={20} />
                                Delete Promo
                            </button>
                            <button
                                onClick={() => setIsDetailModalOpen(false)}
                                className="flex-1 px-6 py-4 bg-[#313131] text-white rounded-3xl hover:bg-[#535353] font-black transition-all shadow-xl shadow-gray-200"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}


            {/* Modal Add */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-[#313131] text-white">
                            <div>
                                <h3 className="text-2xl font-black">Create New Promotion</h3>
                                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-1">Set your discount rules</p>
                            </div>
                            <button onClick={() => setIsAddModalOpen(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all">
                                <XCircle size={24} className="text-white" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="col-span-2 md:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Nama Promosi</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Contoh: Promo Gajian"
                                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-medium text-gray-900 placeholder-gray-400 force-visible-input"
                                    />
                                </div>
                                <div className="col-span-2 md:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Jenis Promo</label>
                                    <select
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-bold"
                                    >
                                        <option value="AUTOMATIC_TOTAL">Diskon Otomatis (Total Belanja)</option>
                                        <option value="VOUCHER">Kode Voucher Manual</option>
                                        <option value="BOGO">Buy X Get Y (BOGO)</option>
                                        <option value="PRODUCT_DISCOUNT">Diskon Item Spesifik</option>
                                    </select>
                                </div>
                            </div>

                            {formData.type === 'VOUCHER' && (
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Kode Voucher</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                        placeholder="CONTOH: GAJIAN10"
                                        className="w-full px-5 py-3.5 bg-gray-100 border-2 border-dashed border-gray-300 rounded-2xl focus:ring-2 focus:ring-purple-500 focus:bg-white focus:border-purple-200 outline-none transition-all font-mono font-black text-purple-600 placeholder-gray-500 force-visible-input"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 p-6 bg-gray-50 rounded-3xl border border-gray-100">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Tipe Diskon</label>
                                    <select
                                        value={formData.discountType}
                                        onChange={(e) => setFormData({ ...formData, discountType: e.target.value as any })}
                                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-bold force-visible-input"
                                    >
                                        <option value="PERCENTAGE">Persentase (%)</option>
                                        <option value="FIXED">Potongan Tetap (Rp)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">
                                        Nilai Diskon {formData.discountType === 'PERCENTAGE' ? '(%)' : '(Rp)'}
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        value={formData.discountValue}
                                        onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-black text-indigo-600 force-visible-input"
                                    />
                                </div>
                                {formData.discountType === 'PERCENTAGE' && (
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Max Diskon (Rp)</label>
                                        <input
                                            type="number"
                                            value={formData.maxDiscount}
                                            onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                                            placeholder="Opsional"
                                            className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-medium force-visible-input"
                                        />
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Minimal Pembelian (Rp)</label>
                                <input
                                    type="number"
                                    value={formData.minPurchase}
                                    onChange={(e) => setFormData({ ...formData, minPurchase: e.target.value })}
                                    placeholder="Opsional - Kosongkan jika tidak ada minimal"
                                    className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-medium force-visible-input"
                                />
                                <p className="text-xs text-gray-500 mt-1.5 ml-1">Promo hanya berlaku jika total belanja mencapai jumlah ini</p>
                            </div>

                            {formData.type === 'BOGO' && (
                                <div className="grid grid-cols-2 gap-6 p-6 bg-orange-50 rounded-3xl border border-orange-100">
                                    <div>
                                        <label className="block text-xs font-bold text-orange-600 uppercase tracking-widest mb-1.5 ml-1">Beli (Qty)</label>
                                        <input
                                            type="number"
                                            required
                                            value={formData.buyQuantity}
                                            onChange={(e) => setFormData({ ...formData, buyQuantity: e.target.value })}
                                            placeholder="Contoh: 2"
                                            className="w-full px-4 py-3 bg-white border border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all font-black text-orange-600 force-visible-input"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-orange-600 uppercase tracking-widest mb-1.5 ml-1">Gratis (Qty)</label>
                                        <input
                                            type="number"
                                            required
                                            value={formData.getQuantity}
                                            onChange={(e) => setFormData({ ...formData, getQuantity: e.target.value })}
                                            placeholder="Contoh: 1"
                                            className="w-full px-4 py-3 bg-white border border-orange-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all font-black text-orange-600 force-visible-input"
                                        />
                                    </div>
                                    <p className="col-span-2 text-xs text-orange-600 font-medium">Contoh: Beli 2 Gratis 1 = Buy 2 Get 1</p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Berlaku Dari</label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.startDate}
                                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-medium force-visible-input"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase tracking-widest mb-1.5 ml-1">Sampai Tanggal</label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.endDate}
                                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-[#313131] outline-none transition-all font-medium force-visible-input"
                                    />
                                </div>
                            </div>

                            {(formData.type === 'BOGO' || formData.type === 'PRODUCT_DISCOUNT') && (
                                <div className="p-6 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-3xl border border-indigo-100">
                                    <label className="block text-sm font-black text-indigo-900 uppercase tracking-widest mb-3">
                                        Pilih Produk (Opsional)
                                    </label>
                                    <p className="text-xs text-indigo-600 mb-4 font-medium">
                                        Kosongkan untuk menerapkan promo ke semua produk. Atau pilih produk spesifik yang berlaku promo.
                                    </p>
                                    
                                    <div className="mb-3">
                                        <input
                                            type="text"
                                            value={searchProduct}
                                            onChange={(e) => setSearchProduct(e.target.value)}
                                            placeholder="Cari produk..."
                                            className="w-full px-4 py-3 bg-white border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium force-visible-input"
                                        />
                                    </div>

                                    <div className="max-h-60 overflow-y-auto space-y-2">
                                        {availableProducts
                                            .filter(p => p.name.toLowerCase().includes(searchProduct.toLowerCase()))
                                            .map(product => (
                                                <label
                                                    key={product.id}
                                                    className="flex items-center gap-3 p-3 bg-white rounded-xl border border-indigo-100 hover:border-indigo-300 cursor-pointer transition-all"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.productIds.includes(product.id)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) {
                                                                setFormData({ ...formData, productIds: [...formData.productIds, product.id] })
                                                            } else {
                                                                setFormData({ ...formData, productIds: formData.productIds.filter(id => id !== product.id) })
                                                            }
                                                        }}
                                                        className="w-4 h-4 text-indigo-600 rounded"
                                                    />
                                                    <div className="flex-1">
                                                        <p className="font-bold text-gray-900 text-sm">{product.name}</p>
                                                        <p className="text-xs text-gray-500">{product.category.name} • Rp {Number(product.price).toLocaleString()}</p>
                                                    </div>
                                                </label>
                                            ))
                                        }
                                    </div>

                                    {formData.productIds.length > 0 && (
                                        <div className="mt-3 p-3 bg-indigo-100 rounded-xl">
                                            <p className="text-xs font-bold text-indigo-700">
                                                {formData.productIds.length} produk dipilih
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="flex gap-4 pt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="flex-1 px-6 py-4 border border-gray-200 text-gray-700 rounded-2xl hover:bg-gray-50 font-black transition-all"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-[2] px-6 py-4 bg-[#313131] text-white rounded-2xl hover:bg-[#535353] font-black transition-all flex justify-center items-center gap-3 shadow-xl"
                                >
                                    {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : (
                                        <>
                                            Simpan Promosi
                                            <ArrowRight size={20} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
