'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    Plus,
    Search,
    Edit,
    Trash2,
    Truck,
    Mail,
    Phone,
    MapPin,
    User,
    Loader2,
    CheckCircle2,
    XCircle,
    ChevronRight,
    Building2
} from 'lucide-react'
import { toast } from 'sonner'

interface Supplier {
    id: number
    name: string
    contactName: string | null
    email: string | null
    phone: string | null
    address: string | null
    isActive: boolean
    createdAt: string
}

export default function SuppliersPage() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        contactName: '',
        email: '',
        phone: '',
        address: '',
        isActive: true
    })

    useEffect(() => {
        fetchSuppliers()
    }, [])

    const fetchSuppliers = async () => {
        try {
            setLoading(true)
            const response = await apiClient.get('/suppliers')
            const data = response.data

            if (Array.isArray(data)) {
                setSuppliers(data)
            } else if (data && Array.isArray(data.data)) {
                setSuppliers(data.data)
            } else {
                setSuppliers([])
            }
        } catch (error) {
            console.error('Fetch error:', error)
            toast.error('Gagal mengambil data supplier')
        } finally {
            setLoading(false)
        }
    }

    const handleOpenModal = (supplier?: Supplier) => {
        if (supplier) {
            setEditingSupplier(supplier)
            setFormData({
                name: supplier.name,
                contactName: supplier.contactName || '',
                email: supplier.email || '',
                phone: supplier.phone || '',
                address: supplier.address || '',
                isActive: supplier.isActive
            })
        } else {
            setEditingSupplier(null)
            setFormData({
                name: '',
                contactName: '',
                email: '',
                phone: '',
                address: '',
                isActive: true
            })
        }
        setShowModal(true)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsSubmitting(true)
            if (editingSupplier) {
                await apiClient.patch(`/suppliers/${editingSupplier.id}`, formData)
                toast.success('Supplier diperbarui')
            } else {
                await apiClient.post('/suppliers', formData)
                toast.success('Supplier ditambahkan')
            }
            setShowModal(false)
            fetchSuppliers()
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Terjadi kesalahan')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus supplier ini?')) return
        try {
            await apiClient.delete(`/suppliers/${id}`)
            toast.success('Supplier berhasil dihapus/dinonaktifkan')
            fetchSuppliers()
        } catch (error) {
            toast.error('Gagal menghapus supplier')
        }
    }

    const filteredSuppliers = suppliers.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.contactName?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Suppliers</h1>
                    <p className="text-gray-600 mt-2">Manage your vendors and supply chain contacts</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Add Supplier</span>
                </button>
            </div>

            {/* Search */}
            <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center mb-8 focus-within:ring-2 focus-within:ring-[#313131] transition-all">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search suppliers by name or contact..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-transparent outline-none font-medium text-gray-900 placeholder:text-gray-400"
                    />
                </div>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-[2rem] border border-gray-100 shadow-sm">
                    <Loader2 className="animate-spin text-[#313131] mb-4" size={48} />
                    <p className="text-gray-500 font-bold tracking-wide">Loading suppliers...</p>
                </div>
            ) : filteredSuppliers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 bg-white rounded-[2rem] border border-gray-100 shadow-sm">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                        <Truck className="text-gray-300" size={40} />
                    </div>
                    <p className="text-xl font-black text-gray-900">No suppliers found</p>
                    <p className="text-gray-500 mt-1 font-medium">Click the button above to add your first supplier.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredSuppliers.map((supplier) => (
                        <div key={supplier.id} className="group bg-white rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col">
                            <div className={`h-2 w-full ${supplier.isActive ? 'bg-gradient-to-r from-indigo-500 to-blue-500' : 'bg-gray-300'}`} />
                            <div className="p-8 flex-1">
                                <div className="flex items-start justify-between mb-6">
                                    <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-[#313131] group-hover:text-white transition-all duration-300 shadow-inner">
                                        <Building2 size={28} />
                                    </div>
                                    <div className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${supplier.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                                        }`}>
                                        {supplier.isActive ? 'Aktif' : 'Non-aktif'}
                                    </div>
                                </div>

                                <h3 className="text-2xl font-black text-gray-900 mb-2 truncate">{supplier.name}</h3>
                                {supplier.contactName && (
                                    <div className="flex items-center gap-2 mb-6">
                                        <User size={14} className="text-indigo-600" />
                                        <span className="text-sm font-bold text-gray-500 truncate">{supplier.contactName}</span>
                                    </div>
                                )}

                                <div className="space-y-3.5 mb-8">
                                    <div className="flex items-center gap-3 text-sm font-medium text-gray-600 group/item">
                                        <div className="p-2 bg-gray-50 rounded-lg group-hover/item:bg-indigo-50 transition-colors">
                                            <Phone size={14} className="text-gray-400 group-hover/item:text-indigo-600" />
                                        </div>
                                        <span>{supplier.phone || '-'}</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm font-medium text-gray-600 group/item">
                                        <div className="p-2 bg-gray-50 rounded-lg group-hover/item:bg-indigo-50 transition-colors">
                                            <Mail size={14} className="text-gray-400 group-hover/item:text-indigo-600" />
                                        </div>
                                        <span className="truncate">{supplier.email || '-'}</span>
                                    </div>
                                    <div className="flex items-start gap-3 text-sm font-medium text-gray-600 group/item">
                                        <div className="p-2 bg-gray-50 rounded-lg group-hover/item:bg-indigo-50 transition-colors">
                                            <MapPin size={14} className="text-gray-400 group-hover/item:text-indigo-600" />
                                        </div>
                                        <span className="line-clamp-2">{supplier.address || '-'}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 pt-6 border-t border-gray-50 mt-auto">
                                    <button
                                        onClick={() => handleOpenModal(supplier)}
                                        className="flex-1 flex items-center justify-center gap-2 py-3 bg-gray-900 hover:bg-black text-white rounded-xl transition-all font-bold text-sm shadow-md active:scale-95"
                                    >
                                        <Edit size={16} />
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => handleDelete(supplier.id)}
                                        className="p-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all shadow-sm active:scale-95"
                                        title="Hapus"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-white/20">
                        <div className="h-2 w-full bg-gradient-to-r from-indigo-600 to-blue-600" />
                        <div className="p-10 border-b border-gray-100 flex items-center justify-between bg-white">
                            <div>
                                <h2 className="text-3xl font-black text-gray-900">{editingSupplier ? 'Ubah Supplier' : 'Supplier Baru'}</h2>
                                <p className="text-gray-500 font-medium mt-1">Lengkapi informasi detail supplier di bawah ini.</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="w-12 h-12 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors text-gray-400">
                                <Plus className="rotate-45" size={28} />
                            </button>
                        </div>

                        <div className="p-10 max-h-[70vh] overflow-y-auto bg-gray-50/30">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-black text-gray-700 mb-2 uppercase tracking-widest">Nama Perusahaan *</label>
                                        <input
                                            required
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-all font-bold text-gray-900 shadow-sm"
                                            placeholder="Contoh: PT. Sumber Makmur"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-black text-gray-700 mb-2 uppercase tracking-widest">Nama Kontak (Sales/PIC)</label>
                                        <input
                                            type="text"
                                            value={formData.contactName}
                                            onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                                            className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-all font-medium text-gray-900 shadow-sm"
                                            placeholder="Nama Sales"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-black text-gray-700 mb-2 uppercase tracking-widest">Telepon</label>
                                            <input
                                                type="tel"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-all font-medium text-gray-900 shadow-sm"
                                                placeholder="08xx..."
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-black text-gray-700 mb-2 uppercase tracking-widest">Email</label>
                                            <input
                                                type="email"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-all font-medium text-gray-900 shadow-sm"
                                                placeholder="supplier@mail.com"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-black text-gray-700 mb-2 uppercase tracking-widest">Alamat Lengkap</label>
                                        <textarea
                                            value={formData.address}
                                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                            className="w-full px-5 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-all font-medium text-gray-900 shadow-sm min-h-[100px] resize-none"
                                            placeholder="Alamat kantor atau gudang supplier..."
                                        />
                                    </div>

                                    <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-200">
                                        <input
                                            type="checkbox"
                                            id="isActive"
                                            checked={formData.isActive}
                                            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                            className="w-6 h-6 accent-indigo-600"
                                        />
                                        <label htmlFor="isActive" className="text-sm font-bold text-gray-700 cursor-pointer select-none">
                                            Status Aktif (Tampilkan dalam list pilihan restock)
                                        </label>
                                    </div>
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 py-4 bg-white border border-gray-200 text-gray-700 rounded-2xl font-black hover:bg-gray-50 transition-all uppercase tracking-widest"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="flex-[2] py-4 bg-gray-900 hover:bg-black text-white rounded-2xl font-black transition-all shadow-xl shadow-gray-200 uppercase tracking-widest active:scale-95 flex items-center justify-center gap-2"
                                    >
                                        {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Simpan Supplier'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
