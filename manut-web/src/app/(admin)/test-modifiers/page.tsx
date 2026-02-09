'use client'

import { useEffect, useState } from 'react'
import apiClient from '@/lib/api-client'

export default function TestModifiersPage() {
    const [products, setProducts] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await apiClient.get('/products?isActive=true')
                console.log(' TEST: Full API Response:', response.data)
                const data = response.data
                if (Array.isArray(data)) {
                    setProducts(data)
                } else if (data && Array.isArray(data.data)) {
                    setProducts(data.data)
                } else {
                    setProducts([])
                }
            } catch (err: any) {
                console.error('❌ TEST: Error fetching products:', err)
                setError(err.message)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [])

    if (loading) return <div className="p-8">Loading...</div>
    if (error) return <div className="p-8 text-red-500">Error: {error}</div>

    return (
        <div className="p-8 max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold mb-6">🧪 Modifier Test Page</h1>

            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6">
                <h2 className="font-bold text-blue-900 mb-2">📊 Test Results:</h2>
                <p className="text-sm text-blue-800">
                    Total Products: <strong>{products.length}</strong>
                </p>
                <p className="text-sm text-blue-800">
                    Products with Modifiers: <strong>
                        {products.filter(p => p.modifierGroups && p.modifierGroups.length > 0).length}
                    </strong>
                </p>
            </div>

            <div className="space-y-6">
                {products.map((product) => (
                    <div key={product.id} className="bg-white border-2 border-gray-200 rounded-xl p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">{product.name}</h3>
                                <p className="text-sm text-gray-600">SKU: {product.sku}</p>
                                <p className="text-lg font-bold text-green-600 mt-2">
                                    Rp {Number(product.price).toLocaleString()}
                                </p>
                            </div>
                            {product.modifierGroups && product.modifierGroups.length > 0 ? (
                                <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
                                    ✅ Has Modifiers ({product.modifierGroups.length})
                                </span>
                            ) : (
                                <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm font-bold">
                                    ❌ No Modifiers
                                </span>
                            )}
                        </div>

                        {product.modifierGroups && product.modifierGroups.length > 0 && (
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                <h4 className="font-bold text-gray-700 mb-3">Modifier Groups:</h4>
                                {product.modifierGroups.map((group: any, index: number) => (
                                    <div key={index} className="mb-4 last:mb-0">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="font-bold text-gray-900">{group.name}</span>
                                            <span className="text-xs bg-gray-200 px-2 py-1 rounded">
                                                Min: {group.minSelect}, Max: {group.maxSelect}
                                            </span>
                                        </div>
                                        <div className="pl-4 space-y-1">
                                            {group.options?.map((option: any) => (
                                                <div key={option.id} className="text-sm text-gray-700">
                                                    • {option.name}
                                                    {Number(option.price) > 0 && (
                                                        <span className="text-green-600 ml-1">
                                                            (+Rp {Number(option.price).toLocaleString()})
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <details className="mt-4">
                            <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700">
                                🔍 View Raw JSON
                            </summary>
                            <pre className="mt-2 bg-gray-900 text-green-400 p-4 rounded text-xs overflow-auto max-h-64">
                                {JSON.stringify(product, null, 2)}
                            </pre>
                        </details>
                    </div>
                ))}
            </div>
        </div>
    )
}
