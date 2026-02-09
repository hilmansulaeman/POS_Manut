
'use client'

import React, { useState, useEffect } from 'react'
import { X, Check } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

interface ProductModifierModalProps {
    product: any
    onConfirm: (product: any, selectedModifiers: any[], totalPrice: number) => void
    onClose: () => void
}

export default function ProductModifierModal({ product, onConfirm, onClose }: ProductModifierModalProps) {
    const [selections, setSelections] = useState<Record<number, any[]>>({}) // groupId -> array of options

    // Initialize selections with defaults if any (optional for now)

    const handleToggleOption = (group: any, option: any) => {
        setSelections(prev => {
            const currentSelection = prev[group.id] || []
            const isSelected = currentSelection.find((s: any) => s.id === option.id)

            if (group.maxSelect === 1) {
                // Radio behavior (Single select)
                return {
                    ...prev,
                    [group.id]: [option]
                }
            } else {
                // Checkbox behavior (Multi select)
                if (isSelected) {
                    return {
                        ...prev,
                        [group.id]: currentSelection.filter((s: any) => s.id !== option.id)
                    }
                } else {
                    if (currentSelection.length >= group.maxSelect) {
                        // Max limit reached
                        return prev
                    }
                    return {
                        ...prev,
                        [group.id]: [...currentSelection, option]
                    }
                }
            }
        })
    }

    const validateSelections = () => {
        for (const group of product.modifierGroups) {
            const count = (selections[group.id] || []).length
            if (count < group.minSelect) {
                return false
            }
        }
        return true
    }

    const isValid = validateSelections()

    const calculateTotal = () => {
        let total = Number(product.price)
        Object.values(selections).forEach(opts => {
            opts.forEach((opt: any) => {
                total += Number(opt.price)
            })
        })
        return total
    }

    const handleConfirm = () => {
        if (!isValid) return

        // Flatten selections into single array
        const allSelectedHelpers = Object.values(selections).flat()
        onConfirm(product, allSelectedHelpers, calculateTotal())
    }

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
                    <div>
                        <h2 className="text-xl font-black text-gray-900">{product.name}</h2>
                        <p className="text-gray-500 text-sm font-medium">{formatCurrency(product.price)}</p>
                    </div>
                    <button onClick={onClose} className="bg-gray-200 text-gray-600 p-2 rounded-full hover:bg-gray-300 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Body (Scrollable) */}
                <div className="p-6 overflow-y-auto flex-1 space-y-8">
                    {product.modifierGroups?.map((group: any) => (
                        <div key={group.id}>
                            <div className="flex justify-between items-end mb-3">
                                <h3 className="text-lg font-bold text-gray-800">{group.name}</h3>
                                <span className="text-xs font-bold uppercase tracking-wider text-gray-400 bg-gray-100 px-2 py-1 rounded-md">
                                    {group.maxSelect === 1 ? 'Pilih 1' : `Pilih s.d ${group.maxSelect}`}
                                    {group.minSelect > 0 && <span className="text-red-500 ml-1">(Wajib)</span>}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 gap-3">
                                {group.options?.map((option: any) => {
                                    const isSelected = (selections[group.id] || []).find((s: any) => s.id === option.id)
                                    return (
                                        <div
                                            key={option.id}
                                            onClick={() => handleToggleOption(group, option)}
                                            className={`
                                                cursor-pointer flex items-center justify-between p-4 rounded-xl border-2 transition-all duration-200
                                                ${isSelected
                                                    ? 'border-[#313131] bg-gray-50 ring-1 ring-[#313131]'
                                                    : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                                                }
                                            `}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`
                                                    w-5 h-5 rounded-full border-2 flex items-center justify-center
                                                    ${isSelected ? 'border-[#313131] bg-[#313131] text-white' : 'border-gray-300'}
                                                `}>
                                                    {isSelected && <Check size={12} strokeWidth={4} />}
                                                </div>
                                                <span className={`font-bold ${isSelected ? 'text-gray-900' : 'text-gray-600'}`}>{option.name}</span>
                                            </div>
                                            {Number(option.price) > 0 && (
                                                <span className="text-sm font-medium text-gray-500">+{formatCurrency(option.price)}</span>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-100 bg-white shrink-0">
                    <button
                        onClick={handleConfirm}
                        disabled={!isValid}
                        className="w-full bg-[#313131] hover:bg-black text-white py-4 rounded-2xl font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all flex justify-between px-8 items-center"
                    >
                        <span>Tambahkan ke Pesanan</span>
                        <span>{formatCurrency(calculateTotal())}</span>
                    </button>
                    {!isValid && (
                        <p className="text-center text-red-500 text-xs font-bold mt-2 uppercase tracking-wide">
                            Mohon lengkapi pilihan yang wajib
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}
