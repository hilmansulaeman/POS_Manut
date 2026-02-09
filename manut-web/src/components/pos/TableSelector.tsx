
import React, { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { Users, CheckCircle, XCircle, Utensils, RefreshCw, X } from 'lucide-react'
import { toast } from 'sonner'

interface Table {
    id: number
    name: string
    capacity: number
    status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED'
    location?: string
}

interface TableSelectorProps {
    onSelectTable: (table: Table) => void
    onClose: () => void
    selectedTableId?: number | null
}

export default function TableSelector({ onSelectTable, onClose, selectedTableId }: TableSelectorProps) {
    const [tables, setTables] = useState<Table[]>([])
    const [loading, setLoading] = useState(true)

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

    const handleClearTable = async (tableId: number, e: React.MouseEvent) => {
        e.stopPropagation() // Prevent selection
        if (!confirm('Kosongkan meja ini? Status akan berubah menjadi Available.')) return

        try {
            await apiClient.patch(`/tables/${tableId}`, { status: 'AVAILABLE' })
            toast.success('Meja berhasil dikosongkan')
            fetchTables() // Refresh
        } catch (error) {
            toast.error('Gagal update status meja')
        }
    }

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2">
                            <Utensils className="text-gray-400" /> Pilih Meja
                        </h2>
                        <p className="text-sm font-medium text-gray-500 mt-1">
                            Silakan pilih meja untuk pesanan ini.
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                        <X size={24} className="text-gray-500" />
                    </button>
                </div>

                <div className="p-8 overflow-y-auto bg-gray-50/50 flex-1">
                    {loading ? (
                        <div className="flex justify-center py-20">
                            <RefreshCw className="animate-spin text-gray-400" size={32} />
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {tables.map(table => {
                                const isSelected = selectedTableId === table.id
                                const isOccupied = table.status === 'OCCUPIED'

                                return (
                                    <div
                                        key={table.id}
                                        onClick={() => onSelectTable(table)}
                                        className={`
                                            relative p-6 rounded-2xl border-2 transition-all cursor-pointer group hover:shadow-lg
                                            ${isSelected
                                                ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-200'
                                                : isOccupied
                                                    ? 'border-red-200 bg-white hover:border-red-300'
                                                    : 'border-white bg-white hover:border-emerald-300'
                                            }
                                        `}
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${table.status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-700' :
                                                table.status === 'OCCUPIED' ? 'bg-red-100 text-red-700' :
                                                    'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {table.status}
                                            </span>
                                            {table.location && (
                                                <span className="text-[10px] font-bold text-gray-400 uppercase">
                                                    {table.location}
                                                </span>
                                            )}
                                        </div>

                                        <h3 className={`text-xl font-black mb-1 ${isSelected ? 'text-indigo-900' : 'text-gray-900'}`}>
                                            {table.name}
                                        </h3>
                                        <div className="flex items-center gap-1 text-xs font-bold text-gray-400">
                                            <Users size={12} />
                                            <span>{table.capacity} Seats</span>
                                        </div>

                                        {isSelected && (
                                            <div className="absolute top-4 right-4 text-indigo-600">
                                                <CheckCircle size={24} />
                                            </div>
                                        )}

                                        {/* Action Button for Occupied Table */}
                                        {isOccupied && (
                                            <button
                                                onClick={(e) => handleClearTable(table.id, e)}
                                                className="absolute bottom-4 right-4 p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                                title="Kosongkan Meja"
                                            >
                                                <XCircle size={16} />
                                            </button>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
