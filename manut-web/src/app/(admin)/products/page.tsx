'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'
import { Plus, Search, Edit, Trash2, X, Upload, Image as ImageIcon, Loader2, ChevronRight, LayoutGrid } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import Image from 'next/image'
import { toast } from 'sonner'

interface Product {
    id: number
    sku: string
    name: string
    description?: string
    price: number
    imageUrl?: string | null
    category: {
        id: number
        name: string
    }
    isActive: boolean
    createdAt: string
    inventory?: {
        quantity: number
    }[]
    modifierGroups?: {
        id: number
        name: string
        minSelect: number
        maxSelect: number
        options: { id: number, name: string, price: number }[]
    }[]
}

interface ProductFormData {
    sku: string
    name: string
    description: string
    price: number
    imageUrl: string
    categoryId: number
    isActive: boolean
    stock: number
    modifierGroups: {
        name: string
        minSelect: number
        maxSelect: number
        options: { name: string, price: number }[]
    }[]
}

export default function ProductsPage() {
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const [showModal, setShowModal] = useState(false)
    const [editingProduct, setEditingProduct] = useState<Product | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const [showStockModal, setShowStockModal] = useState(false)
    const [stockToUpdate, setStockToUpdate] = useState<Product | null>(null)
    const [adjustmentAmount, setAdjustmentAmount] = useState(1)
    const [uploading, setUploading] = useState(false)

    const [categories, setCategories] = useState<{ id: number, name: string }[]>([])

    const [formData, setFormData] = useState<ProductFormData>({
        sku: '',
        name: '',
        description: '',
        price: 0,
        imageUrl: '',
        categoryId: 0,
        isActive: true,
        stock: 0,
        modifierGroups: []
    })

    useEffect(() => {
        fetchProducts()
        fetchCategories()
    }, [])

    const fetchCategories = async () => {
        try {
            const response = await apiClient.get('/categories')
            const data = response.data
            let categoriesList = []

            if (Array.isArray(data)) {
                categoriesList = data
            } else if (data && Array.isArray(data.data)) {
                categoriesList = data.data
            }

            setCategories(categoriesList)

            if (categoriesList.length > 0) {
                setFormData(prev => ({
                    ...prev,
                    categoryId: prev.categoryId || categoriesList[0].id
                }))
            }
        } catch (error) {
            console.error('Error fetching categories:', error)
            toast.error('Failed to load categories')
        }
    }


    const fetchProducts = async () => {
        try {
            const response = await apiClient.get('/products')
            const data = response.data

            if (Array.isArray(data)) {
                setProducts(data)
            } else if (data && Array.isArray(data.data)) {
                setProducts(data.data)
            } else {
                console.warn('Unexpected products response format:', data)
                setProducts([])
            }
        } catch (error) {
            console.error('Error fetching products:', error)
            setProducts([])
        } finally {
            setLoading(false)
        }
    }

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        try {
            setUploading(true)
            // Backend implementation for upload goes here
            // For now using placeholder
            setTimeout(() => {
                setFormData(prev => ({ ...prev, imageUrl: 'https://placehold.co/400' }))
                toast.success('Image uploaded (Demo)')
                setUploading(false)
            }, 1000)
        } catch (error) {
            console.error('Upload failed', error)
            toast.error('Failed to upload image')
            setUploading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        try {
            if (editingProduct) {
                const updateData = {
                    ...formData,
                    inventory: [{ quantity: Number(formData.stock) }]
                }
                await apiClient.put(`/products/${editingProduct.id}`, updateData)
                toast.success('Product updated successfully')
            } else {
                const createData = {
                    ...formData,
                    initialStock: Number(formData.stock)
                }
                await apiClient.post('/products', createData)
                toast.success('Product created successfully')
            }

            setShowModal(false)
            resetForm()
            fetchProducts()
        } catch (error: any) {
            console.error('Save error', error);
            toast.error(error.response?.data?.message || 'Error saving product')
        }
    }

    const handleDelete = async (id: number) => {
        if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return

        try {
            await apiClient.delete(`/products/${id}`)
            fetchProducts()
            toast.success('Product deleted successfully')
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Error deleting product')
        }
    }

    const handleQuickStockUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!stockToUpdate) return

        try {
            const currentStock = stockToUpdate.inventory?.[0]?.quantity || 0
            const newStock = currentStock + adjustmentAmount

            // Simplified update data
            const updateData = {
                name: stockToUpdate.name,
                price: stockToUpdate.price,
                sku: stockToUpdate.sku,
                categoryId: stockToUpdate.category.id,
                isActive: stockToUpdate.isActive,
                inventory: [{ quantity: newStock }]
            }

            await apiClient.put(`/products/${stockToUpdate.id}`, updateData)
            toast.success(`Stock updated for ${stockToUpdate.name}`)
            setShowStockModal(false)
            fetchProducts()
        } catch (error: any) {
            console.error('Stock update error', error)
            toast.error('Failed to update stock')
        }
    }

    const openStockModal = (product: Product) => {
        setStockToUpdate(product)
        setAdjustmentAmount(1)
        setShowStockModal(true)
    }

    const openCreateModal = () => {
        resetForm()
        setEditingProduct(null)
        setShowModal(true)
    }

    const openEditModal = (product: Product) => {
        setEditingProduct(product)
        setFormData({
            sku: product.sku,
            name: product.name,
            description: product.description || '',
            price: product.price,
            imageUrl: product.imageUrl || '',
            categoryId: product.category.id,
            isActive: product.isActive,
            stock: product.inventory?.[0]?.quantity || 0,
            modifierGroups: product.modifierGroups ? product.modifierGroups.map(g => ({
                name: g.name,
                minSelect: g.minSelect,
                maxSelect: g.maxSelect,
                options: g.options.map(o => ({ name: o.name, price: Number(o.price) }))
            })) : []
        })
        setShowModal(true)
    }

    const resetForm = () => {
        setFormData({
            sku: '',
            name: '',
            description: '',
            price: 0,
            imageUrl: '',
            categoryId: categories[0]?.id || 0,
            isActive: true,
            stock: 0,
            modifierGroups: []
        })
    }

    const filteredProducts = products.filter((product) =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="pb-8">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Products</h1>
                    <p className="text-gray-600 mt-2">Manage your product catalog and variants</p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="flex items-center gap-2 bg-[#313131] hover:bg-[#535353] text-white px-5 py-2.5 rounded-xl transition font-bold shadow-lg shadow-[#313131]/10"
                >
                    <Plus size={20} />
                    <span>Add New Product</span>
                </button>
            </div>

            {/* Actions Bar */}
            <div className="flex flex-col md:flex-row gap-4 mb-8">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center flex-1 max-w-md focus-within:ring-2 focus-within:ring-[#313131] transition-all">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by name or SKU..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-transparent outline-none font-medium text-gray-900 placeholder:text-gray-400"
                        />
                    </div>
                </div>
            </div>

            {/* Products Grid/Table */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] w-24">Image</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Product Details</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Category</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Stock</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Price</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</th>
                                <th className="px-6 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <Loader2 className="animate-spin text-[#313131]" size={40} />
                                            <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Loading Products...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredProducts.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="bg-gray-50 p-6 rounded-full">
                                                <LayoutGrid className="text-gray-300" size={48} />
                                            </div>
                                            <p className="text-gray-900 font-bold text-lg">No products found</p>
                                            <p className="text-gray-400 text-sm">Start by adding your first product to the catalog.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredProducts.map((product) => (
                                    <tr key={product.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-6">
                                            <div className="w-16 h-16 relative bg-gray-50 rounded-2xl overflow-hidden border border-gray-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                                                {product.imageUrl ? (
                                                    <img
                                                        src={product.imageUrl}
                                                        alt={product.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <ImageIcon className="text-gray-300" size={24} />
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-6">
                                            <div className="font-black text-gray-900 text-lg leading-tight mb-1">{product.name}</div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-100 px-2 py-0.5 rounded-md">SKU: {product.sku}</span>
                                                {product.modifierGroups && product.modifierGroups.length > 0 && (
                                                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded-md">{product.modifierGroups.length} Modifiers</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-6">
                                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-600">
                                                {product.category.name}
                                            </div>
                                        </td>
                                        <td className="px-6 py-6">
                                            <div className="flex items-center gap-2">
                                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${(product.inventory?.[0]?.quantity || 0) <= 5
                                                    ? 'bg-amber-100 text-amber-700'
                                                    : 'bg-blue-50 text-blue-600'
                                                    }`}>
                                                    {product.inventory?.[0]?.quantity || 0} PCS
                                                </div>
                                                <button
                                                    onClick={() => openStockModal(product)}
                                                    className="p-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-[#313131] hover:text-white transition-all shadow-sm"
                                                    title="Quick Add Stock"
                                                >
                                                    <Plus size={14} />
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-6">
                                            <div className="font-black text-gray-900 text-lg">
                                                {formatCurrency(Number(product.price))}
                                            </div>
                                        </td>
                                        <td className="px-6 py-6">
                                            <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full ${product.isActive
                                                ? 'bg-emerald-100 text-emerald-700'
                                                : 'bg-red-100 text-red-700'
                                                }`}>
                                                {product.isActive ? 'Active' : 'Hidden'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-6 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => openEditModal(product)}
                                                    className="p-3 text-gray-400 hover:text-[#313131] hover:bg-white hover:shadow-sm rounded-2xl transition-all border border-transparent hover:border-gray-100"
                                                >
                                                    <Edit size={20} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(product.id)}
                                                    className="p-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all border border-transparent hover:border-red-100"
                                                >
                                                    <Trash2 size={20} />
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

            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-md overflow-y-auto">
                    <div className="bg-white rounded-[2.5rem] max-w-2xl w-full my-auto shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                        {/* Header */}
                        <div className="p-8 border-b border-gray-100 bg-[#313131] text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-2xl font-black">
                                    {editingProduct ? 'Edit Product' : 'Create Product'}
                                </h2>
                                <p className="text-white/60 text-[10px] font-black uppercase tracking-[0.2em] mt-1">Product Details & Variants</p>
                            </div>
                            <button
                                onClick={() => setShowModal(false)}
                                className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all group"
                            >
                                <Plus size={24} className="rotate-45 group-hover:scale-110 transition-transform text-white" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-8">
                            <div className="space-y-8">
                                {/* Media & Price Row */}
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-start">
                                    <div className="sm:col-span-5 space-y-3">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Product Image</label>
                                        <div className="relative group aspect-square">
                                            <div className="w-full h-full bg-gray-50 rounded-[2rem] border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden transition-all group-hover:border-[#313131] group-hover:bg-gray-100/50">
                                                {formData.imageUrl ? (
                                                    <img src={formData.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-center p-4">
                                                        <ImageIcon className="text-gray-300 mx-auto mb-2" size={32} />
                                                        <p className="text-[10px] font-bold text-gray-400">Click to upload</p>
                                                    </div>
                                                )}
                                                {uploading && (
                                                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                                                        <Loader2 className="animate-spin text-white" size={24} />
                                                    </div>
                                                )}
                                            </div>
                                            <input type="file" accept="image/*" onChange={handleUpload} disabled={uploading} className="absolute inset-0 opacity-0 cursor-pointer" />
                                        </div>
                                    </div>

                                    <div className="sm:col-span-7 space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Price Configuration</label>
                                            <div className="relative">
                                                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-900 font-black">Rp</div>
                                                <input
                                                    type="number"
                                                    required
                                                    min="0"
                                                    value={formData.price}
                                                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                                                    className="w-full pl-14 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-black text-xl text-gray-900"
                                                    placeholder="0"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">SKU identifier</label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={formData.sku}
                                                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900"
                                                    placeholder="COF-001"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Category</label>
                                                <select
                                                    required
                                                    value={formData.categoryId}
                                                    onChange={(e) => setFormData({ ...formData, categoryId: parseInt(e.target.value) })}
                                                    className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900 appearance-none cursor-pointer"
                                                >
                                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                                                {editingProduct ? 'Current Stock' : 'Initial Stock'}
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={formData.stock}
                                                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                                                className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900"
                                                placeholder="0"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Product Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-black text-lg text-gray-900"
                                            placeholder="Enter product name"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Description</label>
                                        <textarea
                                            rows={3}
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                            className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900 resize-none"
                                            placeholder="Add product description..."
                                        />
                                    </div>

                                    <div className="flex items-center gap-4 p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                                        <div className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                id="isActive"
                                                checked={formData.isActive}
                                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                                className="sr-only peer"
                                            />
                                            <div className="w-12 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all"></div>
                                        </div>
                                        <label htmlFor="isActive" className="text-[10px] font-black text-emerald-800 uppercase tracking-widest cursor-pointer">
                                            Display On Terminal
                                        </label>
                                    </div>
                                </div>

                                {/* Modifiers Section */}
                                <div className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100">
                                    <div className="flex justify-between items-center mb-6">
                                        <div>
                                            <h3 className="text-xl font-black text-gray-900">Options & Modifiers</h3>
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Customization rules</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({
                                                ...formData,
                                                modifierGroups: [...formData.modifierGroups, { name: '', minSelect: 0, maxSelect: 1, options: [{ name: '', price: 0 }] }]
                                            })}
                                            className="bg-white px-4 py-2.5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2 text-[#313131]"
                                        >
                                            <Plus size={16} /> Add Group
                                        </button>
                                    </div>

                                    <div className="space-y-6">
                                        {formData.modifierGroups.length === 0 ? (
                                            <div className="text-center py-10 border-2 border-dashed border-gray-100 rounded-2xl">
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No variants added yet</p>
                                            </div>
                                        ) : (
                                            formData.modifierGroups.map((group, groupIndex) => (
                                                <div key={groupIndex} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newGroups = formData.modifierGroups.filter((_, i) => i !== groupIndex)
                                                            setFormData({ ...formData, modifierGroups: newGroups })
                                                        }}
                                                        className="absolute -top-3 -right-3 w-8 h-8 bg-red-50 text-red-500 rounded-full flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-md"
                                                    >
                                                        <X size={16} />
                                                    </button>

                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                                                        <div className="space-y-1">
                                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">Group Name</label>
                                                            <input type="text" placeholder="e.g. Size" value={group.name} onChange={e => {
                                                                const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].name = e.target.value; setFormData({ ...formData, modifierGroups: newGroups })
                                                            }} className="w-full px-4 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:border-[#313131] outline-none font-bold text-sm" />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">Min / Max</label>
                                                            <div className="flex gap-2">
                                                                <input type="number" min="0" value={group.minSelect} onChange={e => {
                                                                    const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].minSelect = parseInt(e.target.value) || 0; setFormData({ ...formData, modifierGroups: newGroups })
                                                                }} className="w-full px-3 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:border-[#313131] outline-none font-bold text-center text-sm" />
                                                                <input type="number" min="1" value={group.maxSelect} onChange={e => {
                                                                    const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].maxSelect = parseInt(e.target.value) || 1; setFormData({ ...formData, modifierGroups: newGroups })
                                                                }} className="w-full px-3 py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:border-[#313131] outline-none font-bold text-center text-sm" />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-2">
                                                        {group.options.map((option, optionIndex) => (
                                                            <div key={optionIndex} className="flex gap-2 items-center bg-gray-50 p-2 rounded-xl border border-transparent hover:border-gray-200 transition-all">
                                                                <input type="text" placeholder="Option" value={option.name} onChange={e => {
                                                                    const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].options[optionIndex].name = e.target.value; setFormData({ ...formData, modifierGroups: newGroups })
                                                                }} className="flex-1 bg-white border border-gray-100 rounded-lg px-3 py-2 font-bold text-xs outline-none" />
                                                                <div className="relative w-24">
                                                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-black text-gray-300">Rp</span>
                                                                    <input type="number" value={option.price} onChange={e => {
                                                                        const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].options[optionIndex].price = parseFloat(e.target.value) || 0; setFormData({ ...formData, modifierGroups: newGroups })
                                                                    }} className="w-full pl-6 pr-2 py-2 bg-white border border-gray-100 rounded-lg font-black text-xs outline-none text-right" />
                                                                </div>
                                                                <button type="button" onClick={() => {
                                                                    const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].options = newGroups[groupIndex].options.filter((_, i) => i !== optionIndex); setFormData({ ...formData, modifierGroups: newGroups })
                                                                }} className="text-gray-300 hover:text-red-500 p-1"><X size={14} /></button>
                                                            </div>
                                                        ))}
                                                        <button type="button" onClick={() => {
                                                            const newGroups = [...formData.modifierGroups]; newGroups[groupIndex].options.push({ name: '', price: 0 }); setFormData({ ...formData, modifierGroups: newGroups })
                                                        }} className="flex items-center justify-center gap-1.5 p-2.5 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:text-[#313131] hover:border-[#313131] transition-all font-black text-[9px] uppercase tracking-widest mt-2"><Plus size={14} /> Add Option</button>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4 border-t border-gray-100">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-4 border-2 border-gray-100 text-gray-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-50 transition-all">Discard</button>
                                <button type="submit" className="flex-[2] py-4 bg-[#313131] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-[#313131]/20 hover:bg-[#535353] transition-all">
                                    {editingProduct ? 'Update Product' : 'Create Product'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showStockModal && stockToUpdate && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-md">
                    <div className="bg-white rounded-[2rem] max-w-sm w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6 bg-[#313131] text-white flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-bold">Quick Stock In</h3>
                                <p className="text-white/60 text-[10px] font-black uppercase tracking-widest mt-1">{stockToUpdate.name}</p>
                            </div>
                            <button onClick={() => setShowStockModal(false)} className="text-white/60 hover:text-white p-2">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleQuickStockUpdate} className="p-8 space-y-6">
                            <div className="space-y-3">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Current Stock</label>
                                <div className="text-2xl font-black text-gray-900 ml-1">
                                    {stockToUpdate.inventory?.[0]?.quantity || 0} PCS
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Add Amount</label>
                                <div className="flex items-center gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setAdjustmentAmount(prev => Math.max(1, prev - 1))}
                                        className="w-12 h-12 rounded-xl border-2 border-gray-100 flex items-center justify-center font-black text-xl hover:bg-gray-50"
                                    >
                                        -
                                    </button>
                                    <input
                                        type="number"
                                        min="1"
                                        value={adjustmentAmount}
                                        onChange={(e) => setAdjustmentAmount(parseInt(e.target.value) || 0)}
                                        className="flex-1 text-center py-3 bg-gray-50 border-2 border-transparent rounded-xl focus:border-[#313131] outline-none font-black text-xl text-gray-900"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setAdjustmentAmount(prev => prev + 1)}
                                        className="w-12 h-12 rounded-xl border-2 border-gray-100 flex items-center justify-center font-black text-xl hover:bg-gray-50"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    className="w-full py-4 bg-[#313131] text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-[#313131]/20 hover:bg-[#535353] transition-all"
                                >
                                    Confirm Stock In (+{adjustmentAmount})
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
