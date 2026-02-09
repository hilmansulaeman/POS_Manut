'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    ArrowLeft,
    Search,
    Filter,
    Calendar,
    ArrowUpRight,
    ArrowDownLeft,
    RefreshCw,
    RotateCcw,
    ClipboardList,
    Loader2
} from 'lucide-react'
import Link from 'next/link'


interface StockMovement {
    id: number
    type: 'SALE' | 'REFUND' | 'RESTOCK' | 'ADJUSTMENT' | 'OPENING_STOCK'
    quantity: number
    balanceAfter: number
    reference: string | null
    notes: string | null
    createdAt: string
    product: {
        name: string
        sku: string
    }
    createdByUser: {
        name: string
    } | null
}

export default function StockHistoryPage() {
    const [movements, setMovements] = useState<StockMovement[]>([])
    const [loading, setLoading] = useState(true)
    const [filters, setFilters] = useState({
        type: '',
        startDate: '',
        endDate: ''
    })
    const [products, setProducts] = useState<any[]>([])
    const [selectedProduct, setSelectedProduct] = useState('')

    const fetchHistory = async () => {
        try {
            setLoading(true)
            const params = new URLSearchParams()
            if (selectedProduct) params.append('productId', selectedProduct)
            if (filters.type) params.append('type', filters.type)
            if (filters.startDate) params.append('startDate', filters.startDate)
            if (filters.endDate) params.append('endDate', filters.endDate)

            const response = await apiClient.get(`/inventory/logs?${params.toString()}`)
            // backend returns an array of movements directly
            setMovements(Array.isArray(response.data) ? response.data : [])
        } catch (error) {
            console.error('Error fetching history:', error)
        } finally {
            setLoading(false)
        }
    }

    // Fetch products for filter dropdown
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await apiClient.get('/products?isActive=true')
                setProducts(res.data?.data ?? [])
            } catch (e) { console.error(e) }
        }
        fetchProducts()
    }, [])

    useEffect(() => {
        fetchHistory()
    }, [selectedProduct, filters])

    const getTypeConfig = (type: string) => {
        switch (type) {
            case 'SALE':
                return { color: 'text-red-600 bg-red-50', icon: ArrowUpRight, label: 'Penjualan' }
            case 'RESTOCK':
                return { color: 'text-green-600 bg-green-50', icon: ArrowDownLeft, label: 'Restock' }
            case 'REFUND':
                return { color: 'text-orange-600 bg-orange-50', icon: RotateCcw, label: 'Refund' }
            case 'ADJUSTMENT':
                return { color: 'text-gray-600 bg-gray-50', icon: RefreshCw, label: 'Penyesuaian' }
            default:
                return { color: 'text-gray-600 bg-gray-50', icon: ClipboardList, label: type }
        }
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <Link
                    href="/inventory"
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
                >
                    <ArrowLeft size={24} />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Kartu Stok (Stock History)</h1>
                    <p className="text-gray-500">Riwayat pergerakan stok masuk dan keluar</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-end">
                {/* Product Filter */}
                <div className="flex-1 min-w-[200px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Filter Produk</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <select
                            value={selectedProduct}
                            onChange={(e) => setSelectedProduct(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white appearance-none force-visible-input"
                        >
                            <option value="">Semua Produk</option>
                            {(products || []).map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Type Filter */}
                <div className="w-[180px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tipe Pergerakan</label>
                    <select
                        value={filters.type}
                        onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white force-visible-input"
                    >
                        <option value="">Semua Tipe</option>
                        <option value="SALE">Penjualan</option>
                        <option value="RESTOCK">Restock (Masuk)</option>
                        <option value="REFUND">Refund (Retur)</option>
                        <option value="ADJUSTMENT">Penyesuaian</option>
                    </select>
                </div>

                {/* Date Filter */}
                <div className="flex gap-2 items-end">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dari Tanggal</label>
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 force-visible-input"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Sampai</label>
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                            className="px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Waktu</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Produk</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Tipe</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Ref / Note</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Jumlah</th>
                                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">Saldo Akhir</th>
                                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase pl-10">User</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center">
                                        <div className="flex justify-center items-center gap-2 text-gray-500">
                                            <Loader2 className="animate-spin" size={20} />
                                            <span>Memuat riwayat stok...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : movements.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                                        Tidak ada data riwayat stok sesuai filter.
                                    </td>
                                </tr>
                            ) : (
                                (movements || []).map((item) => {
                                    const typeInfo = getTypeConfig(item.type)
                                    const Icon = typeInfo.icon
                                    const isPositive = item.quantity > 0

                                    return (
                                        <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                                                <div className="font-medium text-gray-900">
                                                    {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </div>
                                                <div className="text-xs">
                                                    {new Date(item.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900">{item.product.name}</div>
                                                <div className="text-xs text-gray-500 font-mono">{item.product.sku}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>
                                                    <Icon size={14} />
                                                    {typeInfo.label}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-gray-900 font-medium">{item.reference || '-'}</div>
                                                {item.notes && <div className="text-xs text-gray-500 truncate max-w-[200px]">{item.notes}</div>}
                                            </td>
                                            <td className={`px-6 py-4 text-right font-bold text-sm ${isPositive ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                {isPositive ? '+' : ''}{item.quantity}
                                            </td>
                                            <td className="px-6 py-4 text-right font-medium text-gray-900 text-sm">
                                                {item.balanceAfter}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 pl-10">
                                                {item.createdByUser?.name || 'System'}
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
