
'use client'

import React, { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    LayoutGrid,
    Plus,
    Users,
    MapPin,
    Trash2,
    Edit2,
    RefreshCw,
    Search,
    Utensils,
    CheckCircle,
    XCircle,
    RotateCcw,
    X
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface Table {
    id: number
    name: string
    capacity: number
    status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED'
    location?: string
    transactions?: any[]
}

export default function TablesPage() {
    const router = useRouter()
    const [tables, setTables] = useState<Table[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // Modal State
    const [showModal, setShowModal] = useState(false)
    const [editingTable, setEditingTable] = useState<Table | null>(null)
    const [formData, setFormData] = useState({
        name: '',
        capacity: 2,
        location: ''
    })
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        fetchTables()
    }, [])

    const fetchTables = async () => {
        try {
            setLoading(true)
            const res = await apiClient.get('/tables')
            if (res.data.success) {
                setTables(res.data.data)
            }
        } catch (error) {
            console.error('Fetch tables error', error)
            toast.error('Gagal memuat data meja')
        } finally {
            setLoading(false)
        }
    }

    const filteredTables = tables.filter(t =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.location?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleOpenAdd = () => {
        setEditingTable(null)
        setFormData({ name: '', capacity: 2, location: '' })
        setShowModal(true)
    }

    const handleOpenEdit = (table: Table) => {
        setEditingTable(table)
        setFormData({
            name: table.name,
            capacity: table.capacity,
            location: table.location || ''
        })
        setShowModal(true)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setSubmitting(true)
            if (editingTable) {
                // Edit - backend expects PUT for full update
                await apiClient.put(`/tables/${editingTable.id}`, formData)
                toast.success('Meja berhasil diupdate')
            } else {
                // Add
                await apiClient.post('/tables', formData)
                toast.success('Meja berhasil ditambahkan')
            }
            setShowModal(false)
            fetchTables()
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Gagal menyimpan meja')
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Apakah Anda yakin ingin menghapus meja ini?')) return
        try {
            await apiClient.delete(`/tables/${id}`)
            toast.success('Meja dihapus')
            fetchTables()
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Gagal menghapus meja')
        }
    }

    const handleResetStatus = async (id: number) => {
        if (!confirm('Paksa reset status meja menjadi AVAILABLE?')) return
        try {
            await apiClient.patch(`/tables/${id}`, { status: 'AVAILABLE' })
            toast.success('Status meja direset')
            fetchTables()
        } catch (error) {
            toast.error('Gagal reset status')
        }
    }

    return (
        <div className="pb-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 font-bold">Table Management</h1>
                    <p className="text-gray-600 mt-2">Manage your restaurant floor plan and table status</p>
                </div>
                <button
                    onClick={handleOpenAdd}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Add Table</span>
                </button>
            </div>

            {/* Search */}
            <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center mb-8 focus-within:ring-2 focus-within:ring-[#313131] transition-all">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search tables by name or location..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-transparent outline-none font-medium text-gray-900 placeholder:text-gray-400"
                    />
                </div>
            </div>

            {/* Content */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <RefreshCw className="animate-spin text-gray-400" size={32} />
                </div>
            ) : filteredTables.length === 0 ? (
                <div className="text-center py-20 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                    <LayoutGrid className="mx-auto text-gray-300 mb-4" size={48} />
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Belum ada meja</h3>
                    <p className="text-gray-500 mb-4">Mulai dengan menambahkan meja pertama Anda.</p>
                    <button onClick={handleOpenAdd} className="text-indigo-600 font-bold hover:underline">
                        + Tambah Meja
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredTables.map((table) => (
                        <div key={table.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative group">
                            <div className="flex justify-between items-start mb-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${table.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-600' :
                                    table.status === 'OCCUPIED' ? 'bg-red-100 text-red-600' :
                                        'bg-yellow-100 text-yellow-600'
                                    }`}>
                                    <span className="font-black text-lg">{table.id}</span>
                                </div>
                                <div className="text-right">
                                    <span className={`px-2 py-1 rounded-md text-xs font-black uppercase tracking-wider ${table.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700' :
                                        table.status === 'OCCUPIED' ? 'bg-red-50 text-red-700' :
                                            'bg-yellow-50 text-yellow-700'
                                        }`}>
                                        {table.status}
                                    </span>
                                </div>
                            </div>

                            <h3 className="text-xl font-black text-gray-900 mb-1">{table.name}</h3>
                            <div className="text-sm font-medium text-gray-500 flex flex-col gap-1 mb-4">
                                <span className="flex items-center gap-1.5"><Users size={14} /> Kapasitas: {table.capacity} Orang</span>
                                {table.location && <span className="flex items-center gap-1.5"><MapPin size={14} /> {table.location}</span>}
                            </div>

                            <div className="border-t border-gray-100 pt-4 flex justify-end gap-2">
                                {table.status === 'OCCUPIED' && (
                                    <button
                                        onClick={() => handleResetStatus(table.id)}
                                        className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                                        title="Force Reset Status"
                                    >
                                        <RotateCcw size={18} />
                                    </button>
                                )}
                                <button
                                    onClick={() => handleOpenEdit(table)}
                                    className="p-2 text-gray-400 hover:text-[#313131] hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <Edit2 size={18} />
                                </button>
                                <button
                                    onClick={() => handleDelete(table.id)}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Form */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[99999] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-gray-700 bg-[#313131] flex justify-between items-center">
                            <h2 className="text-xl font-bold text-white">
                                {editingTable ? 'Edit Meja' : 'Tambah Meja Baru'}
                            </h2>
                            <button onClick={() => setShowModal(false)} className="text-white hover:text-gray-300 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Nama / Nomor Meja</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Contoh: Meja 01, T-10, VIP-01"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 focus:ring-2 focus:ring-[#313131] outline-none font-medium"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Kapasitas (Orang)</label>
                                <input
                                    type="number"
                                    required
                                    min="1"
                                    value={formData.capacity}
                                    onChange={e => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 focus:ring-2 focus:ring-[#313131] outline-none font-medium"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Lokasi (Opsional)</label>
                                <input
                                    type="text"
                                    value={formData.location}
                                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                                    placeholder="Contoh: Indoor, Outdoor, Lantai 2"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#313131] outline-none font-medium"
                                />
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 px-4 py-3 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 px-4 py-3 rounded-xl bg-[#313131] hover:bg-black text-white font-bold transition-all shadow-lg shadow-gray-200 disabled:opacity-70"
                                >
                                    {submitting ? 'Menyimpan...' : 'Simpan Meja'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
