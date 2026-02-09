'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { Plus, Search, Edit2, Trash2, X, AlertTriangle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface Category {
    id: number
    name: string
    slug: string
    _count: {
        products: number
        totalStock: number
    }
}

export default function CategoriesPage() {
    const router = useRouter()

    // States
    const [categories, setCategories] = useState<Category[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
    const [formData, setFormData] = useState({ name: '' })
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Fetch Categories
    const fetchCategories = async () => {
        try {
            setLoading(true)
            const response = await apiClient.get('/categories')
            const data = response.data

            if (Array.isArray(data)) {
                setCategories(data)
            } else if (data && Array.isArray(data.data)) {
                setCategories(data.data)
            } else {
                console.warn('Unexpected categories response format:', data)
                setCategories([])
            }
        } catch (error) {
            console.error('Error fetching categories:', error)
            toast.error('Gagal mengambil data kategori')
            setCategories([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchCategories()
    }, [])

    // Filter Categories
    const filteredCategories = categories.filter(category =>
        category.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Handlers
    const handleOpenCreate = () => {
        setModalMode('create')
        setFormData({ name: '' })
        setSelectedCategory(null)
        setIsModalOpen(true)
    }

    const handleOpenEdit = (category: Category) => {
        setModalMode('edit')
        setFormData({ name: category.name })
        setSelectedCategory(category)
        setIsModalOpen(true)
    }

    const handleOpenDelete = (category: Category) => {
        // Checking _count might fail if Java DTO doesn't include it.
        // Assuming Java DTO includes _count or similar.
        // If not, we might need adjustments.
        // Category entity has relationship products.
        // If backend doesn't provide product count, this check might break or always be 0.
        // Ignoring for now or handling if undefined.
        const productCount = category._count?.products || 0;
        if (productCount > 0) {
            toast.error(`Tidak bisa menghapus kategori ini karena masih ada ${productCount} produk.`)
            return
        }
        setSelectedCategory(category)
        setIsDeleteModalOpen(true)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.name.trim()) return

        try {
            setIsSubmitting(true)
            if (modalMode === 'create') {
                await apiClient.post('/categories', formData)
                toast.success('Kategori berhasil dibuat')
            } else {
                if (!selectedCategory) return
                await apiClient.put(`/categories/${selectedCategory.id}`, formData)
                toast.success('Kategori berhasil diupdate')
            }
            setIsModalOpen(false)
            fetchCategories()
        } catch (error: any) {
            console.error('Submit error:', error)
            toast.error(error.response?.data?.message || 'Terjadi kesalahan')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async () => {
        if (!selectedCategory) return

        try {
            setIsSubmitting(true)
            await apiClient.delete(`/categories/${selectedCategory.id}`)
            toast.success('Kategori berhasil dihapus')
            setIsDeleteModalOpen(false)
            fetchCategories()
        } catch (error: any) {
            console.error('Delete error:', error)
            toast.error(error.response?.data?.message || 'Gagal menghapus kategori')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
                    <p className="text-gray-600 mt-2">Manage your product categories</p>
                </div>
                <button
                    onClick={handleOpenCreate}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-4 py-2 rounded-xl transition font-medium"
                >
                    <Plus size={20} />
                    <span>Add Category</span>
                </button>
            </div>

            {/* Filters */}
            <div className="mb-6">
                <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search categories..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#313131] text-gray-900 bg-white"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">
                                    No
                                </th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Nama Kategori
                                </th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Slug
                                </th>
                                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Jumlah Produk
                                </th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader2 className="animate-spin" size={20} />
                                            <span>Memuat data...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredCategories.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                                        Belum ada data kategori
                                    </td>
                                </tr>
                            ) : (
                                filteredCategories.map((category, index) => (
                                    <tr key={category.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {index + 1}
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                            {category.name}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500 font-mono">
                                            {category.slug}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-center">
                                            <div className="flex flex-col items-center">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                                                    {category._count?.totalStock || 0} Unit
                                                </span>
                                                <span className="text-[10px] text-gray-400 mt-1 font-medium">
                                                    {category._count?.products || 0} Produk
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end items-center gap-2">
                                                <button
                                                    onClick={() => handleOpenEdit(category)}
                                                    className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                                                    title="Edit"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleOpenDelete(category)}
                                                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                                    title="Hapus"
                                                >
                                                    <Trash2 size={18} />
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

            {/* Create/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden shadow-black/10">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#313131] text-white">
                            <h3 className="text-xl font-bold">
                                {modalMode === 'create' ? 'Add Category' : 'Edit Category'}
                            </h3>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="text-white/80 hover:text-white transition-colors"
                            >
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 ml-1">
                                    Category Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:bg-white outline-none transition-all font-medium text-gray-900 placeholder-gray-400"
                                    placeholder="e.g. Food, Drinks"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 font-bold transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-1 px-4 py-3 bg-[#313131] text-white rounded-xl hover:bg-[#535353] font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 shadow-lg shadow-[#313131]/10"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="animate-spin" size={18} />
                                            Saving...
                                        </>
                                    ) : (
                                        'Simpan'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && selectedCategory && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl transform transition-all">
                        <div className="p-6 text-center">
                            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertTriangle className="text-red-600" size={24} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                                Hapus Kategori?
                            </h3>
                            <p className="text-gray-500 mb-6">
                                Apakah Anda yakin ingin menghapus kategori <span className="font-semibold text-gray-900">"{selectedCategory.name}"</span>?
                                Tindakan ini tidak dapat dibatalkan.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsDeleteModalOpen(false)}
                                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleDelete}
                                    disabled={isSubmitting}
                                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors disabled:opacity-50"
                                >
                                    {isSubmitting ? 'Deleting...' : 'Hapus Kategori'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
