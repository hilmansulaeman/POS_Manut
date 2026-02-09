'use client'

import { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import { toast } from 'sonner'
import { Save, Store, Image as ImageIcon, Receipt, Loader2, RefreshCw, DollarSign, Percent, ShieldAlert } from 'lucide-react'
import Image from 'next/image'

interface StoreSettings {
    name: string
    address: string
    phone: string
    logoUrl: string
    receiptHeader: string
    receiptFooter: string
    taxRate: number
    taxEnabled: boolean
    currencySymbol: string
    currencyCode: string
}

export default function SettingsPage() {
    const [loading, setLoading] = useState(false)
    const [initialLoading, setInitialLoading] = useState(true)
    const [userRole, setUserRole] = useState<string | null>(null)

    // Form State
    const [settings, setSettings] = useState<StoreSettings>({
        name: '',
        address: '',
        phone: '',
        logoUrl: '',
        receiptHeader: '',
        receiptFooter: 'Thank you for shopping with us!',
        taxRate: 11,
        taxEnabled: false,
        currencySymbol: 'Rp',
        currencyCode: 'IDR'
    })

    useEffect(() => {
        fetchSettings()
        checkAccess()
    }, [])

    const checkAccess = async () => {
        try {
            const res = await apiClient.get('/auth/session')
            if (res.data.success) {
                setUserRole(res.data.user.role)
            }
        } catch (error) {
            console.error('Failed to fetch role')
        }
    }

    const fetchSettings = async () => {
        try {
            setInitialLoading(true)
            const response = await apiClient.get('/settings/store')
            if (response.data.success) {
                const data = response.data.data
                setSettings({
                    name: data.name || '',
                    address: data.address || '',
                    phone: data.phone || '',
                    logoUrl: data.logoUrl || '',
                    receiptHeader: data.receiptHeader || '',
                    receiptFooter: data.receiptFooter || 'Thank you for shopping with us!',
                    taxRate: Number(data.taxRate) || 11,
                    taxEnabled: data.taxEnabled ?? false,
                    currencySymbol: data.currencySymbol || 'Rp',
                    currencyCode: data.currencyCode || 'IDR'
                })
            }
        } catch (error) {
            console.error('Error fetching settings:', error)
            toast.error('Failed to load settings')
        } finally {
            setInitialLoading(false)
        }
    }

    const handleSave = async () => {
        if (!settings.name) {
            toast.error('Store name is required')
            return
        }

        try {
            setLoading(true)
            await apiClient.put('/settings/store', settings)
            toast.success('Store settings saved successfully!')

            // Update localStorage as backup/cache for POS if needed immediately
            localStorage.setItem('store_settings', JSON.stringify(settings))

        } catch (error: any) {
            console.error('Save error:', error)
            toast.error(error.response?.data?.error || 'Failed to save settings')
        } finally {
            setLoading(false)
        }
    }

    if (initialLoading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="text-center space-y-4">
                    <Loader2 className="animate-spin text-indigo-600 mx-auto" size={40} />
                    <p className="text-gray-500 font-medium animate-pulse">Memuat pengaturan keamanan...</p>
                </div>
            </div>
        )
    }

    // Role Protection
    const allowedRoles = ['SUPER_ADMIN', 'ADMIN']
    if (userRole && !allowedRoles.includes(userRole)) {
        return (
            <div className="flex h-[80vh] items-center justify-center p-6">
                <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 p-10 text-center space-y-6">
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto">
                        <ShieldAlert className="text-red-600" size={40} />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-black text-gray-900">Akses Ditolak</h2>
                        <p className="text-gray-500">Maaf, akun Anda tidak memiliki izin untuk mengubah pengaturan toko. Silakan hubungi Administrator.</p>
                    </div>
                    <button
                        onClick={() => window.history.back()}
                        className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-all active:scale-95"
                    >
                        Kembali
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="pb-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Store Settings</h1>
                    <p className="text-gray-600 mt-2">Configure your store identity and receipt appearance</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Form Section */}
                <div className="space-y-6">
                    <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
                        <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-50">
                            <div className="w-12 h-12 bg-[#313131] rounded-2xl flex items-center justify-center text-white">
                                <Store size={24} />
                            </div>
                            <div>
                                <h2 className="font-bold text-xl text-gray-900">Store Profile</h2>
                                <p className="text-sm text-gray-500 font-medium">Basic information for your business</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Store Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={settings.name}
                                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white"
                                    placeholder="Enter store name"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Address
                                </label>
                                <textarea
                                    value={settings.address}
                                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all min-h-[80px] text-gray-900 bg-white"
                                    placeholder="Store complete address"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Phone Number
                                </label>
                                <input
                                    type="tel"
                                    value={settings.phone}
                                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white"
                                    placeholder="e.g. 0812-3456-7890"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
                        <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-50">
                            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                                <Receipt size={24} />
                            </div>
                            <div>
                                <h2 className="font-bold text-xl text-gray-900">Receipt Appearance</h2>
                                <p className="text-sm text-gray-500 font-medium">Customize how your tickets look</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Logo Toko
                                </label>
                                <div className="space-y-3">
                                    {/* Current Logo Preview */}
                                    {settings.logoUrl && (
                                        <div className="relative w-32 h-32 border-2 border-gray-200 rounded-xl overflow-hidden bg-gray-50 group">
                                            <img
                                                src={settings.logoUrl}
                                                alt="Current Logo"
                                                className="w-full h-full object-contain p-2"
                                                onError={(e) => {
                                                    (e.target as HTMLImageElement).style.display = 'none'
                                                }}
                                            />
                                            <button
                                                onClick={() => setSettings({ ...settings, logoUrl: '' })}
                                                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}

                                    {/* Upload Zone */}
                                    <div className="relative">
                                        <input
                                            type="file"
                                            id="logo-upload"
                                            accept="image/jpeg,image/jpg,image/png,image/webp"
                                            onChange={async (e) => {
                                                const file = e.target.files?.[0]
                                                if (!file) return

                                                // Validate size
                                                if (file.size > 5 * 1024 * 1024) {
                                                    toast.error('File terlalu besar. Maksimal 5MB.')
                                                    return
                                                }

                                                try {
                                                    setLoading(true)
                                                    const formData = new FormData()
                                                    formData.append('logo', file)

                                                    const res = await apiClient.post('/upload/logo', formData, {
                                                        headers: { 'Content-Type': 'multipart/form-data' }
                                                    })

                                                    if (res.data.success) {
                                                        const newLogoUrl = res.data.data.url
                                                        const updatedSettings = { ...settings, logoUrl: newLogoUrl }
                                                        setSettings(updatedSettings)

                                                        // Auto-save to database
                                                        await apiClient.put('/settings/store', updatedSettings)
                                                        toast.success('Logo berhasil diunggah dan disimpan!')
                                                    }
                                                } catch (error: any) {
                                                    toast.error(error.response?.data?.error || 'Gagal mengunggah logo')
                                                } finally {
                                                    setLoading(false)
                                                }
                                            }}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="logo-upload"
                                            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-indigo-500 hover:bg-indigo-50/50 transition-all group"
                                        >
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <ImageIcon className="w-8 h-8 text-gray-400 group-hover:text-indigo-600 transition-colors mb-2" />
                                                <p className="text-sm text-gray-600 font-medium">
                                                    <span className="text-indigo-600 font-bold">Klik untuk upload</span> atau drag & drop
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">PNG, JPG, WebP (Max. 5MB)</p>
                                            </div>
                                        </label>
                                    </div>

                                    {/* Alternative: URL Input */}
                                    <div className="relative">
                                        <div className="absolute inset-0 flex items-center">
                                            <div className="w-full border-t border-gray-200"></div>
                                        </div>
                                        <div className="relative flex justify-center text-xs">
                                            <span className="bg-white px-2 text-gray-500">atau gunakan URL</span>
                                        </div>
                                    </div>

                                    <div className="relative">
                                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                        <input
                                            type="url"
                                            value={settings.logoUrl}
                                            onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white"
                                            placeholder="https://example.com/logo.png"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Receipt Header Message (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={settings.receiptHeader}
                                    onChange={(e) => setSettings({ ...settings, receiptHeader: e.target.value })}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white"
                                    placeholder="e.g. Welcome to Our Store"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Receipt Footer Message
                                </label>
                                <textarea
                                    value={settings.receiptFooter}
                                    onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white"
                                    placeholder="Message at bottom of receipt..."
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8">
                        <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-50">
                            <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                                <DollarSign size={24} />
                            </div>
                            <div>
                                <h2 className="font-bold text-xl text-gray-900">Regional & Tax</h2>
                                <p className="text-sm text-gray-500 font-medium">Configure currency and PPN rates</p>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Currency Symbol
                                    </label>
                                    <input
                                        type="text"
                                        value={settings.currencySymbol}
                                        onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white font-bold"
                                        placeholder="Rp"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Currency Code
                                    </label>
                                    <input
                                        type="text"
                                        value={settings.currencyCode}
                                        onChange={(e) => setSettings({ ...settings, currencyCode: e.target.value })}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white"
                                        placeholder="IDR"
                                    />
                                </div>
                            </div>

                            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-gray-200">
                                        <Percent className="text-emerald-600" size={18} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">Tax / PPN</p>
                                        <p className="text-xs text-gray-500">Enable automatic tax calculation</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSettings({ ...settings, taxEnabled: !settings.taxEnabled })}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${settings.taxEnabled ? 'bg-emerald-600' : 'bg-gray-200'}`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.taxEnabled ? 'translate-x-6' : 'translate-x-1'}`}
                                    />
                                </button>
                            </div>

                            {settings.taxEnabled && (
                                <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Tax Rate (%)
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            value={settings.taxRate}
                                            onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })}
                                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent transition-all text-gray-900 bg-white font-bold"
                                            placeholder="11"
                                        />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">%</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="w-full bg-[#313131] hover:bg-[#535353] text-white py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-gray-200 active:scale-[0.99]"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                        Save Changes
                    </button>
                </div>

                {/* Preview Section */}
                <div>
                    <div className="sticky top-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-lg text-gray-900">Live Preview</h3>
                            <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded">Receipt Mode</span>
                        </div>

                        <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 max-w-sm mx-auto">
                            {/* Receipt Paper Effect */}
                            <div className="relative text-center space-y-4 text-gray-900">
                                {/* Logo Preview */}
                                {settings.logoUrl && (
                                    <div className="mb-4 flex justify-center">
                                        <div className="relative w-24 h-24">
                                            <img
                                                src={settings.logoUrl}
                                                alt="Store Logo"
                                                className="w-full h-full object-contain"
                                                onError={(e) => {
                                                    // Hide broken image
                                                    (e.target as HTMLImageElement).style.display = 'none'
                                                }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div>
                                    {settings.receiptHeader && (
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">{settings.receiptHeader}</p>
                                    )}
                                    <h1 className="text-2xl font-bold text-gray-900 break-words">{settings.name || 'Store Name'}</h1>
                                    <p className="text-sm text-gray-600 mt-1 break-words px-4">{settings.address || 'Address Line 1'}</p>
                                    <p className="text-sm text-gray-600">{settings.phone || '0812-3456-7890'}</p>
                                </div>

                                <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span>Order #12345</span>
                                        <span className="text-gray-600">12:30 PM</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Cashier</span>
                                        <span>Admin</span>
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 my-4"></div>

                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span>Item A (x2)</span>
                                        <span>Rp 20.000</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Item B (x1)</span>
                                        <span>Rp 15.000</span>
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 my-4"></div>

                                <div className="space-y-1 text-sm font-medium">
                                    <div className="flex justify-between">
                                        <span>Subtotal</span>
                                        <span>{settings.currencySymbol} 35.000</span>
                                    </div>
                                    {settings.taxEnabled && (
                                        <div className="flex justify-between text-gray-500">
                                            <span>Tax ({settings.taxRate}%)</span>
                                            <span>{settings.currencySymbol} {(35000 * settings.taxRate / 100).toLocaleString()}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between pt-2">
                                        <span className="font-bold">Total</span>
                                        <span className="font-bold text-lg">
                                            {settings.currencySymbol} {(35000 * (1 + (settings.taxEnabled ? settings.taxRate / 100 : 0))).toLocaleString()}
                                        </span>
                                    </div>
                                </div>

                                <div className="border-t-2 border-dashed border-gray-200 my-6"></div>

                                <div className="text-center">
                                    <p className="text-sm font-medium text-gray-900 italic">"{settings.receiptFooter || 'Thank you!'}"</p>
                                    <p className="text-xs text-gray-500 mt-4">Powered by POS Manut</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
