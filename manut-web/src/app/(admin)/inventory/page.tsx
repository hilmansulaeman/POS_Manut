'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { Plus, Search, Package, AlertTriangle, Loader2, History, RefreshCw, SlidersHorizontal, ShieldAlert, ArrowRight, ChevronRight, LayoutGrid, Box, Truck } from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'
import Link from 'next/link'

interface InventoryItem {
    id: number
    sku: string
    name: string
    category: string
    price: string
    costPrice: string
    imageUrl: string | null
    currentStock: number
    minStock: number
    isActive: boolean
}

interface Supplier {
    id: number
    name: string
}

export default function InventoryPage() {
    // States
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [userRole, setUserRole] = useState<string | null>(null)
    const [suppliers, setSuppliers] = useState<Supplier[]>([])

    // Modal & Restock States
    const [isRestockModalOpen, setIsRestockModalOpen] = useState(false)
    const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false)
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
    const [restockForm, setRestockForm] = useState<{ quantity: number, costPrice: number, supplierId: number | '', notes: string }>({
        quantity: 1,
        costPrice: 0,
        supplierId: '',
        notes: ''
    })
    const [adjustForm, setAdjustForm] = useState<{ quantity: number, type: 'plus' | 'minus', notes: string }>({
        quantity: 1,
        type: 'plus',
        notes: ''
    })
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Fetch Inventory
    const fetchInventory = async () => {
        try {
            setLoading(true)
            const response = await apiClient.get('/inventory')
            const responseData = response.data
            let rawData = []

            if (Array.isArray(responseData)) {
                rawData = responseData
            } else if (responseData && Array.isArray(responseData.data)) {
                rawData = responseData.data
            } else {
                console.warn('Unexpected inventory response format:', responseData)
                rawData = []
            }

            const mappedData: InventoryItem[] = rawData.map((inv: any) => ({
                id: inv.product.id,
                sku: inv.product.sku,
                name: inv.product.name,
                category: inv.product.category?.name || 'Uncategorized',
                price: inv.product.price,
                costPrice: inv.product.costPrice || 0,
                imageUrl: inv.product.imageUrl,
                currentStock: inv.quantity,
                minStock: inv.minStock,
                isActive: inv.product.isActive
            }))

            setInventory(mappedData)
        } catch (error) {
            console.error('Error fetching inventory:', error)
            toast.error('Gagal mengambil data stok')
            setInventory([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchInventory()
        checkAccess()
        fetchSuppliers()
    }, [])

    const fetchSuppliers = async () => {
        try {
            const res = await apiClient.get('/suppliers')
            const data = res.data

            if (Array.isArray(data)) {
                setSuppliers(data)
            } else if (data && Array.isArray(data.data)) {
                setSuppliers(data.data)
            } else {
                setSuppliers([])
            }
        } catch (error) {
            console.error('Failed to fetch suppliers')
            setSuppliers([])
        }
    }

    const checkAccess = () => {
        try {
            const userStr = localStorage.getItem('user')
            if (userStr) {
                const user = JSON.parse(userStr)
                setUserRole(user.role)
            }
        } catch (error) {
            console.error('Failed to read role from storage')
        }
    }

    const filteredInventory = inventory.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleOpenRestock = (item: InventoryItem) => {
        setSelectedItem(item)
        setRestockForm({
            quantity: 1,
            costPrice: Number(item.costPrice),
            supplierId: '',
            notes: ''
        })
        setIsRestockModalOpen(true)
    }

    const handleRestockSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedItem) return

        if (restockForm.quantity < 1) {
            toast.error('Jumlah restock minimal 1')
            return
        }

        try {
            setIsSubmitting(true)
            const payload = {
                items: [{
                    productId: selectedItem.id,
                    quantity: Number(restockForm.quantity),
                    costPrice: Number(restockForm.costPrice),
                    supplierId: restockForm.supplierId === '' ? null : Number(restockForm.supplierId),
                    notes: restockForm.notes
                }]
            }

            await apiClient.post('/inventory/restock', payload)
            toast.success('Restock berhasil disimpan')
            setIsRestockModalOpen(false)
            fetchInventory()
        } catch (error: any) {
            console.error('Restock error:', error)
            toast.error(error.response?.data?.message || 'Gagal melakukan restock')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleOpenAdjust = (item: InventoryItem) => {
        setSelectedItem(item)
        setAdjustForm({
            quantity: 1,
            type: 'minus',
            notes: ''
        })
        setIsAdjustModalOpen(true)
    }

    const handleAdjustSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedItem) return

        if (adjustForm.quantity < 1) {
            toast.error('Jumlah penyesuaian minimal 1')
            return
        }

        try {
            setIsSubmitting(true)
            const finalQuantity = adjustForm.type === 'plus' ? adjustForm.quantity : -adjustForm.quantity

            await apiClient.patch('/inventory/adjustment', {
                productId: selectedItem.id,
                quantityChange: finalQuantity,
                type: 'ADJUSTMENT'
            })

            toast.success('Penyesuaian stok berhasil disimpan')
            setIsAdjustModalOpen(false)
            fetchInventory()
        } catch (error: any) {
            console.error('Adjustment error:', error)
            toast.error(error.response?.data?.message || 'Gagal menyesuaikan stok')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleSync = async () => {
        toast.info('Sinkronisasi data sedang dalam pengembangan')
    }

    return (
        <div className="pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 tracking-tight">Inventory Terminal</h1>
                    <p className="text-gray-500 mt-2 font-medium">Provisioning and liquidity management for your catalog</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={handleSync}
                        className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-gray-100 text-gray-900 rounded-[1.25rem] hover:bg-gray-50 transition-all font-black text-xs uppercase tracking-widest shadow-sm"
                    >
                        <RefreshCw size={18} />
                        Sync History
                    </button>
                    <Link
                        href="/inventory/history"
                        className="flex items-center gap-2 px-6 py-3 bg-[#313131] text-white rounded-[1.25rem] hover:bg-[#535353] transition-all font-black text-xs uppercase tracking-widest shadow-xl shadow-[#313131]/10"
                    >
                        <History size={18} />
                        Stock Archive
                    </Link>
                </div>
            </div>

            {/* Actions Bar */}
            <div className="flex flex-col md:flex-row gap-4 mb-8">
                <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center flex-1 max-w-md focus-within:ring-2 focus-within:ring-[#313131] transition-all">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Identify product by name or SKU..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-transparent outline-none font-bold text-gray-900 placeholder:text-gray-400"
                        />
                    </div>
                </div>
            </div>

            {/* Main Content Container */}
            <div className="bg-white rounded-[3rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    {userRole && !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(userRole) ? (
                        <div className="p-24 text-center">
                            <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-8 text-rose-500">
                                <ShieldAlert size={48} />
                            </div>
                            <h2 className="text-2xl font-black text-gray-900">Access Restricted</h2>
                            <p className="text-gray-400 font-bold mt-2 max-w-sm mx-auto uppercase tracking-widest text-[10px]">Security clearance required for inventory manipulation</p>
                        </div>
                    ) : (
                        <table className="w-full">
                            <thead className="bg-gray-50/50 border-b border-gray-100">
                                <tr>
                                    <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Asset Index</th>
                                    <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Product Intelligence</th>
                                    <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Classification</th>
                                    <th className="px-10 py-6 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Unit Valuation</th>
                                    <th className="px-10 py-6 text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Manifest</th>
                                    <th className="px-10 py-6 text-right text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Executive Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-10 py-24 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <div className="w-12 h-12 border-4 border-gray-100 border-t-[#313131] rounded-full animate-spin" />
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Loading Manifest...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredInventory.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-10 py-24 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <Box className="text-gray-100" size={64} />
                                                <p className="text-gray-900 font-black text-lg">No inventory records</p>
                                                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Awaiting catalog synchronization</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredInventory.map((item, index) => (
                                        <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-10 py-8">
                                                <span className="text-xs font-black text-gray-300 group-hover:text-gray-900 transition-colors">#{index + 1}</span>
                                            </td>
                                            <td className="px-10 py-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-14 h-14 bg-gray-100 rounded-2xl relative overflow-hidden flex-shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300 flex items-center justify-center">
                                                        {item.imageUrl ? (
                                                            <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
                                                        ) : (
                                                            <Package className="text-gray-300" size={24} />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="text-lg font-black text-gray-900 leading-tight mb-1">{item.name}</div>
                                                        <div className="inline-flex text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">SKU: {item.sku}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-10 py-8">
                                                <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                    {item.category}
                                                </span>
                                            </td>
                                            <td className="px-10 py-8 text-right">
                                                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 italic">MSRP</div>
                                                <div className="text-base font-black text-gray-900">
                                                    Rp {Number(item.price).toLocaleString()}
                                                </div>
                                            </td>
                                            <td className="px-10 py-8 text-center">
                                                <div className={`inline-flex flex-col items-center px-6 py-3 rounded-2xl shadow-sm ${item.currentStock <= item.minStock
                                                    ? 'bg-rose-50 border border-rose-100 text-rose-700'
                                                    : 'bg-emerald-50 border border-emerald-100 text-emerald-700'
                                                    }`}>
                                                    <span className="text-xl font-black">{item.currentStock}</span>
                                                    <span className="text-[8px] font-black uppercase tracking-[0.2em] mt-1 opacity-60">Available</span>
                                                </div>
                                            </td>
                                            <td className="px-10 py-8 text-right">
                                                <div className="flex justify-end gap-3">
                                                    <button
                                                        onClick={() => handleOpenAdjust(item)}
                                                        className="p-3 bg-white border-2 border-gray-100 text-gray-400 hover:text-amber-600 hover:border-amber-100 hover:bg-amber-50 rounded-2xl transition-all"
                                                        title="Inventory Adjustment"
                                                    >
                                                        <SlidersHorizontal size={20} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleOpenRestock(item)}
                                                        className="flex items-center gap-2 px-5 py-3 bg-[#313131] hover:bg-[#535353] text-white rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest active:scale-95 shadow-lg shadow-[#313131]/10"
                                                    >
                                                        <Plus size={16} />
                                                        Restock
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Restock Modal */}
            {isRestockModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="bg-white rounded-[3rem] w-full max-w-lg shadow-2xl overflow-hidden">
                        <div className="p-10 border-b border-gray-100 bg-[#313131] text-white flex items-center justify-between">
                            <div>
                                <h3 className="text-2xl font-black uppercase tracking-tight">Rapid Provisioning</h3>
                                <p className="text-white/60 text-[10px] font-black uppercase tracking-[0.2em] mt-1">Stock Injection: {selectedItem.name}</p>
                            </div>
                            <button onClick={() => setIsRestockModalOpen(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all group">
                                <Plus size={24} className="rotate-45 group-hover:scale-110 transition-transform" />
                            </button>
                        </div>

                        <form onSubmit={handleRestockSubmit} className="p-10 space-y-8">
                            <div className="grid grid-cols-2 gap-6 p-6 bg-gray-50 rounded-3xl border border-gray-100">
                                <div>
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Current Manifest</p>
                                    <p className="text-xl font-black text-gray-900">{selectedItem.currentStock} Units</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Threshold</p>
                                    <p className="text-xl font-black text-rose-500">{selectedItem.minStock} Units</p>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Quantity Inbound</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={restockForm.quantity}
                                        onChange={(e) => setRestockForm({ ...restockForm, quantity: Number(e.target.value) })}
                                        className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-black text-2xl text-gray-900"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Asset Valuation (Cost per Unit)</label>
                                    <div className="relative">
                                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-900 font-black">Rp</span>
                                        <input
                                            type="number"
                                            min="0"
                                            value={restockForm.costPrice}
                                            onChange={(e) => setRestockForm({ ...restockForm, costPrice: Number(e.target.value) })}
                                            className="w-full pl-16 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-black text-xl text-gray-900"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Liquidity Provider (Supplier)</label>
                                    <div className="relative">
                                        <Truck className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                        <select
                                            value={restockForm.supplierId}
                                            onChange={(e) => setRestockForm({ ...restockForm, supplierId: e.target.value ? Number(e.target.value) : '' })}
                                            className="w-full pl-16 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900 appearance-none cursor-pointer"
                                        >
                                            <option value="">Undefined Provider</option>
                                            {suppliers.map(s => (
                                                <option key={s.id} value={s.id}>{s.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsRestockModalOpen(false)}
                                    className="flex-1 px-8 py-5 border-2 border-gray-100 text-gray-400 rounded-3xl font-black transition-all uppercase tracking-widest text-[10px] hover:bg-gray-50"
                                >
                                    Discard
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-[2] px-10 py-5 bg-[#313131] text-white rounded-3xl hover:bg-[#535353] font-black transition-all shadow-2xl shadow-[#313131]/20 uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-3"
                                >
                                    {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Execute Provisioning'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Adjustment Modal */}
            {isAdjustModalOpen && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in zoom-in duration-300">
                    <div className="bg-white rounded-[3rem] w-full max-w-md shadow-2xl overflow-hidden border border-gray-100">
                        <div className="p-10 border-b border-gray-100 bg-amber-50">
                            <h3 className="text-2xl font-black text-amber-900 flex items-center gap-3 uppercase tracking-tighter">
                                <SlidersHorizontal size={24} />
                                Stock Correction
                            </h3>
                            <p className="text-amber-700/60 font-bold text-[10px] uppercase tracking-widest mt-1">Manual manifest adjustment</p>
                        </div>
                        <form onSubmit={handleAdjustSubmit} className="p-10 space-y-8">
                            <div className="grid grid-cols-2 gap-3 p-1.5 bg-gray-100 rounded-[1.5rem] border border-gray-200">
                                <button
                                    type="button"
                                    onClick={() => setAdjustForm({ ...adjustForm, type: 'minus' })}
                                    className={`py-4 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${adjustForm.type === 'minus' ? 'bg-[#313131] text-white shadow-xl' : 'text-gray-400 hover:text-gray-900'}`}
                                >
                                    Reduction
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setAdjustForm({ ...adjustForm, type: 'plus' })}
                                    className={`py-4 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${adjustForm.type === 'plus' ? 'bg-emerald-600 text-white shadow-xl' : 'text-gray-400 hover:text-gray-900'}`}
                                >
                                    Augmentation
                                </button>
                            </div>

                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Delta Value (Units)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={adjustForm.quantity}
                                        onChange={(e) => setAdjustForm({ ...adjustForm, quantity: Number(e.target.value) })}
                                        className="w-full px-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-black text-2xl text-gray-900"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Reason Code (Optional)</label>
                                    <textarea
                                        value={adjustForm.notes}
                                        onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                                        className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl focus:ring-4 focus:ring-[#313131]/10 focus:bg-white focus:border-[#313131] outline-none transition-all font-bold text-gray-900 resize-none h-24"
                                        placeholder="Enter adjustment narrative..."
                                    />
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setIsAdjustModalOpen(false)}
                                    className="flex-1 px-6 py-5 border-2 border-gray-100 text-gray-400 rounded-3xl font-black transition-all uppercase tracking-widest text-[10px] hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className={`flex-[2] px-8 py-5 rounded-3xl text-white font-black transition-all shadow-xl uppercase tracking-widest text-[10px] flex items-center justify-center gap-3 ${adjustForm.type === 'minus' ? 'bg-rose-500 shadow-rose-200' : 'bg-emerald-600 shadow-emerald-200'}`}
                                >
                                    {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Commit Adjustment'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
