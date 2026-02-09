'use client'

import React, { useState, useEffect } from 'react'
import apiClient from '@/lib/api-client'
import {
    LayoutDashboard,
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    Search,
    Package,
    CheckCircle,
    X,
    Receipt,
    History,
    MoreVertical,
    Ticket,
    Tag,
    Percent,
    Loader2,
    CreditCard,
    Coffee,
    ChevronDown,
    LogOut,
    Menu,
    Clock,
    Lock,
    Wallet,
    Utensils
} from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@/lib/utils'
import TableSelector from '@/components/pos/TableSelector'
import ProductModifierModal from '@/components/pos/ProductModifierModal'

// Types
interface Product {
    id: number
    name: string
    price: number
    sku: string
    description?: string
    category: {
        id: number
        name: string
    }
    imageUrl?: string | null
    inventory: {
        quantity: number
    }[]
    modifierGroups?: any[]
}

interface Shift {
    id: number
    initialCash: number
    startTime: any
    cashier: { name: string }
    status: 'OPEN' | 'CLOSED'
}

interface CartItem extends Product {
    quantity: number
    modifiers?: any[]
    uniqueKey?: string
}

interface ShiftStatus {
    id: number
    openedAt: string
    initialCash: number
}

export default function POSPage() {
    const router = useRouter()

    // State
    const [loading, setLoading] = useState(true)
    const [products, setProducts] = useState<Product[]>([])
    const [cart, setCart] = useState<CartItem[]>([])
    const [cartInitialized, setCartInitialized] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
    const [showPaymentModal, setShowPaymentModal] = useState(false)

    // Modifier State
    const [showModifierModal, setShowModifierModal] = useState(false)
    const [selectedProductForModifier, setSelectedProductForModifier] = useState<Product | null>(null)

    // Payments
    const [isLoading, setIsLoading] = useState(false)

    // Payment Data inputs
    const [paymentMethod, setPaymentMethod] = useState('CASH')
    const [paymentAmount, setPaymentAmount] = useState('')
    const [customerName, setCustomerName] = useState('')
    const [customerPhone, setCustomerPhone] = useState('')
    const [customerSearchQuery, setCustomerSearchQuery] = useState('')
    const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null)
    const [customerSearchResults, setCustomerSearchResults] = useState<any[]>([])
    const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null)
    const [showCustomerDropdown, setShowCustomerDropdown] = useState(false)
    const [showHistoryModal, setShowHistoryModal] = useState(false)
    const [transactions, setTransactions] = useState<any[]>([])
    const [loadingHistory, setLoadingHistory] = useState(false)

    // Receipt
    const [receiptData, setReceiptData] = useState<any>(null)
    const [showReceiptModal, setShowReceiptModal] = useState(false)

    // Shift Management
    const [shift, setShift] = useState<Shift | null>(null)
    const [showStartShiftModal, setShowStartShiftModal] = useState(false)
    const [showEndShiftModal, setShowEndShiftModal] = useState(false)
    const [initialCashInput, setInitialCashInput] = useState('')
    const [notesInput, setNotesInput] = useState('')
    const [finalCashInput, setFinalCashInput] = useState('')
    const [closingSummary, setClosingSummary] = useState<any>(null)

    // Table Management
    const [showTableSelector, setShowTableSelector] = useState(false)
    const [selectedTable, setSelectedTable] = useState<any>(null)

    const onSelectTable = (table: any) => {
        if (table.status === 'OCCUPIED' && selectedTable?.id !== table.id) {
            toast.error('Meja ini sedang terisi. (Fitur Split Bill / Join Table belum tersedia)')
            return
        }
        setSelectedTable(table)
        setShowTableSelector(false)
        console.log("Selected Table:", table)
    }

    useEffect(() => {
        checkShift()
    }, [])

    const checkShift = async () => {
        try {
            const res = await apiClient.get('/shifts/current')
            if (res.status === 200 && res.data) {
                setShift(res.data)
                fetchProducts()
                fetchActivePromotions()
            } else if (res.status === 204 || !res.data) {
                setShift(null)
                setShowStartShiftModal(true)
            }
        } catch (error) {
            console.error('Check shift error', error)
            setShowStartShiftModal(true)
        } finally {
            setLoading(false)
        }
    }

    const handleStartShift = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            setIsLoading(true)
            const response = await apiClient.post('/shifts/start', {
                initialCash: parseFloat(initialCashInput) || 0,
                notes: notesInput
            })
            setShift(response.data)
            setShowStartShiftModal(false)
            fetchProducts()
            toast.success('Shift berhasil dibuka')
        } catch (error: any) {
            toast.error(error.response?.data || 'Gagal membuka shift')
        } finally {
            setIsLoading(false)
        }
    }

    const handleEndShift = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!shift) return
        try {
            setIsLoading(true)
            const res = await apiClient.post('/shifts/end', {
                finalCash: parseFloat(finalCashInput) || 0,
                notes: notesInput
            })
            // Backend returns Shift object directly
            setClosingSummary(res.data)
            toast.success('Shift berhasil ditutup')
            setShift(null)
            // Modal remains open to show closingSummary
        } catch (error) {
            toast.error('Gagal menutup shift')
        } finally {
            setIsLoading(false)
        }
    }

    // Discount
    const [discountValue, setDiscountValue] = useState('')
    const [discountType, setDiscountType] = useState<'amount' | 'percentage'>('amount')

    // Tax
    const [taxEnabled, setTaxEnabled] = useState(false)
    const [taxRate, setTaxRate] = useState(11) // Default PPN 11%

    // Loyalty Points redemption
    const [usePoints, setUsePoints] = useState(false)
    const [pointsToRedeem, setPointsToRedeem] = useState(0)
    const POINTS_CONVERSION_RATE = 100 // 1 point = Rp 100 (Bisa disesuaikan)

    const [showPromoModal, setShowPromoModal] = useState(false)
    const [applyingPromo, setApplyingPromo] = useState(false)
    const [promoCode, setPromoCode] = useState('')
    const [appliedPromotion, setAppliedPromotion] = useState<any>(null)
    const [activePromotions, setActivePromotions] = useState<any[]>([])
    const [promoManuallyRemoved, setPromoManuallyRemoved] = useState(false)

    // Barcode Scanning
    const [scannerBuffer, setScannerBuffer] = useState('')
    const [lastScanTime, setLastScanTime] = useState(0)

    // Audio FX
    const playBeep = () => {
        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext
            if (!AudioContext) return
            const ctx = new AudioContext()
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.frequency.setValueAtTime(1200, ctx.currentTime)
            gain.gain.setValueAtTime(0.1, ctx.currentTime)
            osc.start()
            osc.stop(ctx.currentTime + 0.1)
        } catch (e) { console.error(e) }
    }

    const playSuccessTone = () => {
        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext
            if (!AudioContext) return
            const ctx = new AudioContext()
            const now = ctx.currentTime

            // Tone 1
            const osc1 = ctx.createOscillator()
            const gain1 = ctx.createGain()
            osc1.connect(gain1)
            gain1.connect(ctx.destination)
            osc1.frequency.setValueAtTime(800, now)
            gain1.gain.setValueAtTime(0.1, now)
            osc1.start(now)
            osc1.stop(now + 0.1)

            // Tone 2 (High)
            const osc2 = ctx.createOscillator()
            const gain2 = ctx.createGain()
            osc2.connect(gain2)
            gain2.connect(ctx.destination)
            osc2.frequency.setValueAtTime(1200, now + 0.1)
            gain2.gain.setValueAtTime(0.1, now + 0.1)
            osc2.start(now + 0.1)
            osc2.stop(now + 0.4)
        } catch (e) { console.error(e) }
    }

    // Keyboard Shortcuts & Barcode Listener
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Hotkeys
            if (e.key === 'F2') {
                e.preventDefault()
                document.getElementById('product-search-input')?.focus()
                toast('Mode Cari (F2)', { position: 'bottom-right', duration: 1000 })
                return
            }
            if (e.key === 'F4') {
                e.preventDefault()
                if (cart.length > 0) setShowPaymentModal(true)
                else toast.error('Keranjang masih kosong')
                return
            }
            if (e.key === 'Escape') {
                if (showPaymentModal) setShowPaymentModal(false)
                if (showCustomerDropdown) setShowCustomerDropdown(false)
                return
            }

            // Scanner Logic: If focus is not on an input or textarea
            const target = e.target as HTMLElement
            const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'

            if (!isInput) {
                const now = Date.now()
                // If more than 100ms since last key, assume new scan
                if (now - lastScanTime > 100) {
                    setScannerBuffer(e.key === 'Enter' ? '' : e.key)
                } else {
                    if (e.key !== 'Enter') {
                        setScannerBuffer(prev => prev + e.key)
                    }
                }
                setLastScanTime(now)

                if (e.key === 'Enter' && scannerBuffer.length > 2) {
                    handleBarcodeScan(scannerBuffer)
                    setScannerBuffer('')
                }
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [cart, showPaymentModal, showCustomerDropdown, scannerBuffer, lastScanTime])

    const handleBarcodeScan = (code: string) => {
        const product = products.find(p => p.sku.toLowerCase() === code.toLowerCase())
        if (product) {
            addToCart(product)
            playBeep()
            toast.success(`Scanned: ${product.name}`, { position: 'bottom-right' })
        } else {
            console.log('Barcode not found:', code)
        }
    }

    // Store Settings
    const [storeSettings, setStoreSettings] = useState({
        name: 'POS MANUT',
        address: 'Jl. Contoh No. 123',
        phone: '021-12345678',
        logoUrl: '',
        receiptHeader: '',
        receiptFooter: '',
        taxRate: 11,
        taxEnabled: false,
        currencySymbol: 'Rp',
        currencyCode: 'IDR'
    })

    // Initial Load
    useEffect(() => {
        checkShift()
        fetchStoreSettings()

        // Load cart
        const savedCart = localStorage.getItem('pos_cart')
        if (savedCart) {
            try {
                setCart(JSON.parse(savedCart))
            } catch (e) {
                console.error('Failed to parse cart', e)
            }
        }
        setCartInitialized(true)
    }, [])

    // Save cart
    useEffect(() => {
        if (!cartInitialized) return
        localStorage.setItem('pos_cart', JSON.stringify(cart))
    }, [cart, cartInitialized])

    const fetchStoreSettings = async () => {
        try {
            const response = await apiClient.get('/settings/store')
            if (response.data.success) {
                const data = response.data.data
                setStoreSettings(data)
                setTaxRate(Number(data.taxRate) || 0)
                setTaxEnabled(data.taxEnabled || false)
                localStorage.setItem('store_settings', JSON.stringify(data))
            }
        } catch (error) {
            console.error('Failed to fetch store settings', error)
            const saved = localStorage.getItem('store_settings')
            if (saved) setStoreSettings(JSON.parse(saved))
        }
    }

    const checkShiftStatus = async () => {
        await checkShift()
    }

    const fetchProducts = async () => {
        try {
            const response = await apiClient.get('/products?isActive=true')
            const data = response.data

            if (Array.isArray(data)) {
                setProducts(data)
            } else if (data && Array.isArray(data.data)) {
                setProducts(data.data)
            } else {
                setProducts([])
            }
        } catch (error) {
            console.error('Error fetching products:', error)
            setProducts([])
        } finally {
            setLoading(false)
        }
    }

    const fetchActivePromotions = async () => {
        try {
            const response = await apiClient.get('/promotions?activeOnly=true')
            const data = response.data

            if (Array.isArray(data)) {
                setActivePromotions(data)
            } else if (data && Array.isArray(data.data)) {
                setActivePromotions(data.data)
            } else {
                setActivePromotions([])
            }
        } catch (error) {
            console.error('Error fetching promotions:', error)
            setActivePromotions([])
        }
    }

    // Calculations
    const { subtotal, discountAmount, promoDiscountAmount, tax, total, pointsDiscount } = React.useMemo(() => {
        // Ensure price is a number for calculation
        const sub = cart.reduce((sum, item) => sum + (Number(item.price || 0) * item.quantity), 0)

        // Manual Discount
        let dAmount = 0
        if (discountValue) {
            const val = parseFloat(discountValue) || 0
            if (discountType === 'percentage') {
                dAmount = (sub * val) / 100
            } else {
                dAmount = val
            }
        }

        const ptsDisc = usePoints ? (Number(pointsToRedeem || 0) * POINTS_CONVERSION_RATE) : 0

        // Promotion Discount Calculation
        let pDiscAmount = 0
        if (appliedPromotion) {
            const promoVal = Number(appliedPromotion.discountValue || 0)
            const maxDisc = Number(appliedPromotion.maxDiscount || 0)

            if (appliedPromotion.type === 'VOUCHER' || appliedPromotion.type === 'AUTOMATIC_TOTAL') {
                if (appliedPromotion.discountType === 'PERCENTAGE') {
                    pDiscAmount = (sub * promoVal) / 100
                    if (maxDisc > 0 && pDiscAmount > maxDisc) pDiscAmount = maxDisc
                } else {
                    pDiscAmount = promoVal
                }
            } else if (appliedPromotion.type === 'PRODUCT_DISCOUNT') {
                // If products array is empty, it applies to ALL products
                const hasSpecificProducts = appliedPromotion.products && appliedPromotion.products.length > 0
                const promoProductIds = hasSpecificProducts
                    ? appliedPromotion.products.map((p: any) => String(p.id))
                    : []

                cart.forEach(item => {
                    // Check if eligible: either Global (no specific products) OR ID matches
                    if (!hasSpecificProducts || promoProductIds.includes(String(item.id))) {
                        const itemSubtotal = Number(item.price || 0) * item.quantity
                        if (appliedPromotion.discountType === 'PERCENTAGE') {
                            pDiscAmount += (itemSubtotal * promoVal) / 100
                        } else {
                            pDiscAmount += promoVal * item.quantity
                        }
                    }
                })
                if (maxDisc > 0 && pDiscAmount > maxDisc) pDiscAmount = maxDisc
            } else if (appliedPromotion.type === 'BOGO') {
                const hasSpecificProducts = appliedPromotion.products && appliedPromotion.products.length > 0
                const promoProductIds = hasSpecificProducts
                    ? appliedPromotion.products.map((p: any) => String(p.id))
                    : []

                const buyQty = Number(appliedPromotion.buyQuantity || 1)
                const getQty = Number(appliedPromotion.getQuantity || 1)

                cart.forEach(item => {
                    if (!hasSpecificProducts || promoProductIds.includes(String(item.id))) {
                        // Math: every (buy + get) items, user gets 'get' items free
                        const sets = Math.floor(item.quantity / (buyQty + getQty))
                        const freeQty = sets * getQty
                        pDiscAmount += (freeQty * Number(item.price || 0))
                    }
                })
            }
        }

        const taxable = sub - dAmount - pDiscAmount
        const tx = taxEnabled ? (taxable * (parseFloat(taxRate as any) || 0)) / 100 : 0
        const grandTotal = sub - dAmount - pDiscAmount + tx - ptsDisc

        return {
            subtotal: sub,
            discountAmount: dAmount,
            promoDiscountAmount: pDiscAmount,
            tax: tx,
            pointsDiscount: ptsDisc,
            total: Math.max(0, grandTotal)
        }
    }, [cart, discountValue, discountType, appliedPromotion, taxEnabled, taxRate, usePoints, pointsToRedeem])



    const handleApplyVoucher = async () => {
        if (!promoCode) return
        try {
            setApplyingPromo(true)
            const response = await apiClient.post('/promotions/validate', {
                code: promoCode,
                subtotal
            })
            setAppliedPromotion(response.data.data)
            toast.success('Promo berhasil digunakan!')
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Kode promo tidak valid')
        } finally {
            setApplyingPromo(false)
        }
    }

    // Auto apply automatic promotions
    useEffect(() => {
        if (activePromotions.length === 0) return

        // Don't auto-apply if user manually removed the promo
        if (promoManuallyRemoved) return

        // Don't auto-apply if a voucher is already manually applied
        if (appliedPromotion?.type === 'VOUCHER' && appliedPromotion?.isManualSelection) return

        // Don't override if it was a manual selection from modal (non-voucher)
        if (appliedPromotion?.isManualSelection && appliedPromotion?.type !== 'VOUCHER') return

        const autoPromos = activePromotions
            .filter(p => {
                // If it has a code, it's not automatic
                if (p.code) return false

                if (p.type === 'AUTOMATIC_TOTAL') {
                    return p.minPurchase === null || subtotal >= Number(p.minPurchase)
                }

                if (p.type === 'BOGO' || p.type === 'PRODUCT_DISCOUNT') {
                    // Check minimum purchase first
                    if (p.minPurchase && subtotal < Number(p.minPurchase)) {
                        return false
                    }
                    // Check if any product in cart matches
                    if (!p.products || !Array.isArray(p.products) || p.products.length === 0) {
                        return false
                    }
                    const promoProductIds = p.products.map((pp: any) => pp.id)
                    return cart.some(item => promoProductIds.includes(item.id))
                }

                return false
            })
            .sort((a, b) => Number(b.discountValue) - Number(a.discountValue))

        if (autoPromos.length > 0) {
            setAppliedPromotion(autoPromos[0])
        } else if (appliedPromotion && !appliedPromotion.isManualSelection && appliedPromotion.type !== 'VOUCHER' && !appliedPromotion.code) {
            setAppliedPromotion(null)
        }
    }, [subtotal, cart, activePromotions, appliedPromotion?.type, appliedPromotion?.code, appliedPromotion?.isManualSelection])

    // Reset manual removal flag when cart changes (item added/removed)
    useEffect(() => {
        if (promoManuallyRemoved && cart.length > 0) {
            setPromoManuallyRemoved(false)
        }
    }, [cart.length])

    // Search customers when search query changes
    useEffect(() => {
        const searchCustomers = async () => {
            if (!customerSearchQuery || selectedCustomerId) return
            try {
                const response = await apiClient.get('/customers/search', {
                    params: { query: customerSearchQuery }
                })
                const data = response.data
                const results = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.data)
                        ? data.data
                        : data
                            ? [data]
                            : []

                setCustomerSearchResults(results)
                setShowCustomerDropdown(results.length > 0)
            } catch (error) {
                console.error('Error searching customers:', error)
            }
        }

        const timer = setTimeout(searchCustomers, 300)
        return () => clearTimeout(timer)
    }, [customerSearchQuery, selectedCustomerId])

    // Fetch transaction history
    const fetchTransactionHistory = async () => {
        try {
            setLoadingHistory(true)
            // Get today's transactions
            const today = new Date()
            today.setHours(0, 0, 0, 0)
            const tomorrow = new Date(today)
            tomorrow.setDate(tomorrow.getDate() + 1)

            const response = await apiClient.get('/transactions', {
                params: {
                    startDate: today.toISOString(),
                    endDate: tomorrow.toISOString(),
                    limit: 50
                }
            })
            setTransactions(response.data.data || [])
        } catch (error) {
            console.error('Error fetching transaction history:', error)
        } finally {
            setLoadingHistory(false)
        }
    }

    // Handlers
    const handleOpenShift = async (e: React.FormEvent) => {
        await handleStartShift(e)
    }

    const addToCart = (product: Product) => {
        if (!shift) {
            toast.error('Buka shift terlebih dahulu untuk melakukan transaksi')
            setShowStartShiftModal(true)
            return
        }

        // If product has modifiers, open modal
        if (product.modifierGroups && product.modifierGroups.length > 0) {
            setSelectedProductForModifier(product)
            setShowModifierModal(true)
            return
        }

        addProductToCart(product)
    }

    const addProductToCart = (product: Product, modifiers: any[] = [], finalPrice: number = 0) => {
        setCart(prev => {
            // Generate unique key for items with modifiers
            const uniqueKey = modifiers.length > 0
                ? `${product.id}-${JSON.stringify(modifiers.map(m => m.id).sort())}`
                : `${product.id}`

            const existing = prev.find(item => (item.uniqueKey || `${item.id}`) === uniqueKey)

            if (existing) {
                // Check stock
                const inventory = Array.isArray(product.inventory) ? product.inventory[0]?.quantity || 0 : 0
                if (existing.quantity >= inventory) {
                    toast.error('Stok mencukupi')
                    return prev
                }

                return prev.map(item =>
                    (item.uniqueKey || `${item.id}`) === uniqueKey
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                )
            }

            // Check stock for new item
            const inventory = Array.isArray(product.inventory) ? product.inventory[0]?.quantity || 0 : 0
            if (inventory <= 0) {
                toast.error('Stok habis')
                return prev
            }

            const newPrice = finalPrice > 0 ? finalPrice : Number(product.price)

            return [...prev, {
                ...product,
                quantity: 1,
                modifiers,
                price: newPrice, // Override price with calculated total
                uniqueKey
            }]
        })

        if (showModifierModal) {
            setShowModifierModal(false)
            setSelectedProductForModifier(null)
        }
    }

    const removeFromCart = (itemToRemove: CartItem) => {
        const itemKey = itemToRemove.uniqueKey || `${itemToRemove.id}`

        setCart(prev => {
            const existing = prev.find(item => (item.uniqueKey || `${item.id}`) === itemKey)
            if (existing && existing.quantity > 1) {
                return prev.map(item =>
                    (item.uniqueKey || `${item.id}`) === itemKey
                        ? { ...item, quantity: item.quantity - 1 }
                        : item
                )
            }
            return prev.filter(item => (item.uniqueKey || `${item.id}`) !== itemKey)
        })
    }

    const removeLineItem = (itemToRemove: CartItem) => {
        const itemKey = itemToRemove.uniqueKey || `${itemToRemove.id}`
        setCart(prev => prev.filter(item => (item.uniqueKey || `${item.id}`) !== itemKey))
    }
    const handleProcessPayment = async () => {
        try {
            setLoading(true)

            let effectiveCustomerId = selectedCustomerId

            // If customer info provided but not selected from list, create new
            if (!effectiveCustomerId && customerPhone && customerName) {
                try {
                    const newCustomerResponse = await apiClient.post('/customers', {
                        name: customerName,
                        phone: customerPhone
                    })
                    const createdCustomer = newCustomerResponse.data?.data || newCustomerResponse.data
                    if (createdCustomer?.id) {
                        effectiveCustomerId = createdCustomer.id
                        setSelectedCustomerId(effectiveCustomerId)
                    }
                } catch (error) {
                    console.error('Error creating customer:', error)
                }
            }

            const transactionData: any = {
                customerId: effectiveCustomerId || null,
                items: cart.map(item => ({
                    productId: item.id,
                    quantity: item.quantity,
                    price: item.price,
                    modifiers: item.modifiers || []
                })),
                subtotal: Number(subtotal),
                total: Number(total),
                discount: Number(discountAmount),
                tax: Number(tax),
                paymentStatus: 'PAID',
                paymentMethod,
                pointsRedeemed: usePoints ? Number(pointsToRedeem) : 0,
                pointsValue: Number(pointsDiscount),
                promoDiscount: Number(promoDiscountAmount),
                tableId: selectedTable?.id || null,
                cashReceived: paymentMethod === 'CASH' ? parseFloat(paymentAmount) : null
            }
            // Only include promotionId if it exists
            if (appliedPromotion?.id) {
                transactionData.promotionId = appliedPromotion.id
            }

            console.log('📤 Sending transaction data:', transactionData)

            const response = await apiClient.post('/transactions', transactionData)
            const completedTransaction = response.data?.data || response.data

            if (!completedTransaction?.transactionNo) {
                throw new Error('Invalid transaction response')
            }

            // Prepare receipt data
            const receipt = {
                transactionNo: completedTransaction.transactionNo,
                date: new Date().toLocaleDateString('id-ID'),
                time: new Date().toLocaleTimeString('id-ID'),
                items: cart.map(item => ({
                    name: item.name,
                    quantity: item.quantity,
                    price: Number(item.price),
                    subtotal: Number(item.price) * item.quantity
                })),
                subtotal,
                discount: discountAmount,
                tax,
                total,
                pointsRedeemed: usePoints ? pointsToRedeem : 0,
                pointsValue: usePoints ? (pointsToRedeem * POINTS_CONVERSION_RATE) : 0,
                promoDiscount: promoDiscountAmount,
                promoName: appliedPromotion?.name || '',
                paymentMethod,
                customerName: customerName || 'Guest',
                cashReceived: paymentMethod === 'CASH' ? parseFloat(paymentAmount) : total,
                change: paymentMethod === 'CASH' ? parseFloat(paymentAmount) - total : 0
            }

            setReceiptData(receipt)
            setShowReceiptModal(true)

            playSuccessTone()
            toast.success('Transaction Successful!', {
                description: 'Click Print Receipt to print'
            })

            // Reset form
            setCart([])
            setUsePoints(false)
            setPointsToRedeem(0)
            setShowPaymentModal(false)
            setPaymentAmount('')
            setCustomerName('')
            setCustomerPhone('')
            setCustomerSearchQuery('')
            setSelectedCustomerId(null)
            setCustomerSearchResults([])
            setDiscountValue('')
            setDiscountType('amount')
            setTaxEnabled(false)
            setTaxRate(11)
            setPromoCode('')
            setAppliedPromotion(null)
            setPromoManuallyRemoved(false)
            setSelectedTable(null)

            // Refresh transaction history
            fetchTransactionHistory()
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Transaction failed')
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        try {
            await apiClient.post('/auth/logout')
            router.push('/login')
        } catch (error) {
            console.error('Logout error:', error)
        }
    }

    const handlePrintReceipt = () => {
        window.print()
    }

    const handleCloseShift = async () => {
        try {
            setLoading(true)
            const response = await apiClient.post('/shifts/end', {
                finalCash: parseFloat(finalCashInput) || 0,
                notes: notesInput
            })

            setClosingSummary(response.data)
            toast.success('Shift closed successfully')

            // Redirect to login after 3 seconds
            setTimeout(() => {
                router.push('/login')
            }, 3000)
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to close shift')
        } finally {
            setLoading(false)
        }
    }

    // Filtering
    const filteredProducts = (products || []).filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesCategory = selectedCategory ? p.category?.id === selectedCategory : true
        return matchesSearch && matchesCategory
    })

    const categories = Array.from(new Set((products || []).map(p => JSON.stringify(p.category))))
        .map(str => JSON.parse(str))

    if (loading && !showStartShiftModal) {
        return (
            <div className="min-h-screen bg-[#313131] flex items-center justify-center text-white">
                <Loader2 className="animate-spin mr-2" /> Loading POS...
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-100 flex overflow-hidden">
            {/* Left Side - Product Grid */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Top Bar */}
                <div className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shadow-sm z-10">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                            <input
                                id="product-search-input"
                                type="text"
                                placeholder="Search products... (F2)"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-[#535353] bg-gray-50 force-visible-input"
                            />
                        </div>

                        {/* Categories */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedCategory === null
                                    ? 'bg-[#313131] text-white'
                                    : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                                    }`}
                            >
                                All
                            </button>
                            {categories.map((cat: any) => (
                                <button
                                    key={cat.id}
                                    onClick={() => setSelectedCategory(cat.id)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedCategory === cat.id
                                        ? 'bg-[#313131] text-white'
                                        : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                                        }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {shift ? (
                            <button
                                onClick={() => setShowEndShiftModal(true)}
                                className="text-right hover:bg-gray-50 p-2 rounded-lg transition-all border border-transparent hover:border-gray-200"
                            >
                                <p className="text-sm font-black text-gray-900">{shift.cashier?.name || 'Cashier'}</p>
                                <p className="text-xs text-emerald-600 font-bold flex items-center justify-end gap-1">
                                    <Clock size={12} /> Shift Open
                                </p>
                            </button>
                        ) : (
                            <div className="text-right opacity-50">
                                <p className="text-sm font-medium text-gray-900">System Standby</p>
                                <p className="text-xs text-gray-500 font-medium">No Shift</p>
                            </div>
                        )}
                        <button
                            onClick={() => {
                                setShowHistoryModal(true)
                                fetchTransactionHistory()
                            }}
                            className="p-2 text-gray-400 hover:text-[#313131] hover:bg-gray-100 rounded-lg transition-colors"
                            title="Transaction History"
                        >
                            <Menu size={20} />
                        </button>
                        <button
                            onClick={() => setShowTableSelector(true)}
                            className={`mr-2 px-3 py-2 rounded-lg border transition-all flex items-center gap-2 ${selectedTable
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                : 'hover:bg-gray-50 border-transparent hover:border-gray-200'
                                }`}
                        >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${selectedTable ? 'bg-indigo-100' : 'bg-gray-100 text-gray-500'}`}>
                                {selectedTable ? <Utensils size={14} /> : <LayoutDashboard size={14} />}
                            </div>
                            <div className="text-left hidden sm:block">
                                <p className="text-xs text-gray-500 font-medium">Table</p>
                                <p className="text-sm font-bold text-gray-900">
                                    {selectedTable ? selectedTable.name : 'Select'}
                                </p>
                            </div>
                        </button>
                        <button
                            onClick={handleLogout}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <LogOut size={20} />
                        </button>
                    </div>
                </div>

                {/* Grid */}
                <div className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredProducts.map(product => (
                            <button
                                key={product.id}
                                onClick={() => addToCart(product)}
                                className="bg-white p-4 rounded-xl shadow-sm hover:shadow-md transition-all text-left flex flex-col h-full border border-gray-100 group"
                            >
                                <div className="aspect-square bg-gray-100 rounded-lg mb-4 relative overflow-hidden">
                                    {product.imageUrl ? (
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img
                                            src={product.imageUrl}
                                            alt={product.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                                            <Package size={48} />
                                        </div>
                                    )}
                                </div>

                                {/* Low Stock Badge */}
                                {product.inventory && product.inventory[0]?.quantity <= 10 && (
                                    <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold z-10 ${product.inventory[0]?.quantity === 0
                                        ? 'bg-red-600 text-white'
                                        : 'bg-yellow-500 text-white'
                                        }`}>
                                        {product.inventory[0]?.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                                    </div>
                                )}

                                {/* Active Promotion Badge */}
                                {activePromotions.some(p =>
                                    (p.type === 'PRODUCT_DISCOUNT' || p.type === 'BOGO') &&
                                    p.products && Array.isArray(p.products) &&
                                    p.products.some((pp: any) => pp.id === product.id)
                                ) && (
                                        <div className="absolute top-2 left-2 px-2 py-1 bg-indigo-600 text-white rounded-full text-[10px] font-black uppercase z-10 shadow-sm flex items-center gap-1 animate-pulse">
                                            <Tag size={10} />
                                            PROMO
                                        </div>
                                    )}

                                <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-indigo-600 transition-colors uppercase text-sm tracking-tight">{product.name}</h3>

                                <p className="text-sm text-gray-500 mb-2">{product.sku}</p>
                                <div className="flex items-center justify-between mt-auto">
                                    <div className="font-bold text-[#313131]">
                                        {formatCurrency(product.price)}
                                    </div>
                                    {product.inventory && (
                                        <div className={`text-xs font-medium ${product.inventory[0]?.quantity <= 10 ? 'text-red-600' : 'text-gray-500'
                                            }`}>
                                            Stock: {product.inventory[0]?.quantity}
                                        </div>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Side - Cart */}
            <div className="w-[400px] bg-white border-l border-gray-200 flex flex-col shadow-xl z-20">
                <div className="h-16 px-6 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                        <ShoppingCart size={20} />
                        Current Order
                    </h2>
                    <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-medium">
                        {cart.length} Items
                    </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400">
                            <ShoppingCart size={48} className="mb-4 opacity-50" />
                            <p>Cart is empty</p>
                            <p className="text-sm">Select products to start order</p>
                        </div>
                    ) : (
                        cart.map((item) => (
                            <div key={item.uniqueKey || item.id} className="flex gap-4 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-colors">
                                <div className="w-16 h-16 bg-gray-100 rounded-md flex-shrink-0 flex items-center justify-center">
                                    <Package size={24} className="text-gray-400" />
                                </div>
                                <div className="flex-1 min-w-0 flex items-center justify-between">
                                    <div>
                                        <h4 className="font-medium text-gray-900 truncate">{item.name}</h4>
                                        {item.modifiers && item.modifiers.length > 0 && (
                                            <p className="text-xs text-gray-500 font-medium leading-tight mt-1">
                                                {item.modifiers.map(m => m.name).join(', ')}
                                            </p>
                                        )}
                                        <p className="text-[#313131] font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1">
                                        <button
                                            onClick={() => removeFromCart(item)}
                                            className="w-6 h-6 flex items-center justify-center hover:bg-gray-100 rounded text-gray-600"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="text-sm font-bold w-6 text-center text-gray-900">{item.quantity}</span>
                                        <button
                                            onClick={() => addProductToCart(item, item.modifiers, Number(item.price))}
                                            className="w-6 h-6 flex items-center justify-center hover:bg-gray-100 rounded text-gray-600"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer Totals */}
                <div className="p-6 bg-gray-50 border-t border-gray-200">
                    {/* Discount Section */}
                    <div className="mb-4 pb-4 border-b border-gray-200">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Discount</label>
                        <div className="flex gap-2">
                            <div className="flex-1 flex gap-2">
                                <input
                                    type="number"
                                    value={discountValue}
                                    onChange={(e) => setDiscountValue(e.target.value)}
                                    placeholder="0"
                                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#313131] focus:border-transparent text-sm force-visible-input"
                                />
                                <div className="flex border border-gray-300 rounded-lg overflow-hidden">
                                    <button
                                        onClick={() => setDiscountType('amount')}
                                        className={`px-3 py-2 text-xs font-medium transition-colors ${discountType === 'amount'
                                            ? 'bg-[#313131] text-white'
                                            : 'bg-white text-gray-600 hover:bg-gray-50'
                                            }`}
                                    >
                                        Rp
                                    </button>
                                    <button
                                        onClick={() => setDiscountType('percentage')}
                                        className={`px-3 py-2 text-xs font-medium transition-colors ${discountType === 'percentage'
                                            ? 'bg-[#313131] text-white'
                                            : 'bg-white text-gray-600 hover:bg-gray-50'
                                            }`}
                                    >
                                        %
                                    </button>
                                </div>
                            </div>
                        </div>
                        {discountAmount > 0 && (
                            <p className="text-xs text-green-600 mt-1">
                                Discount: -{formatCurrency(discountAmount)}
                            </p>
                        )}
                    </div>

                    {/* Promotion Section */}
                    <div className="mb-4 pb-4 border-b border-gray-200">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Promosi / Voucher</label>

                        {appliedPromotion ? (
                            <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl space-y-3 shadow-inner">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-white rounded-lg text-indigo-600 shadow-sm border border-indigo-100">
                                            <Ticket size={16} />
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-indigo-700 uppercase tracking-tight">{appliedPromotion.name}</p>
                                            <p className="text-[10px] text-indigo-500 font-medium">{appliedPromotion.type.replace('_', ' ')}</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            setAppliedPromotion(null)
                                            setPromoCode('')
                                            setPromoManuallyRemoved(true)
                                        }}
                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Hapus Promo"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                                <div className="flex items-center justify-between text-indigo-700">
                                    <span className="text-xs font-bold">Potongan:</span>
                                    <span className="text-sm font-black">-{formatCurrency(promoDiscountAmount)}</span>
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={() => setShowPromoModal(true)}
                                className="w-full py-3.5 bg-white border-2 border-dashed border-gray-200 rounded-xl text-gray-500 font-bold text-sm hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50/30 transition-all flex items-center justify-center gap-2 group"
                            >
                                <Ticket size={18} className="group-hover:scale-110 transition-transform" />
                                Pilih Promo Tersedia
                            </button>
                        )}
                    </div>


                    <div className="space-y-3 mb-6">
                        <div className="flex justify-between text-sm text-gray-600">
                            <span>Subtotal</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                        {discountAmount > 0 && (
                            <div className="flex justify-between text-sm text-green-600">
                                <span>Discount</span>
                                <span>-{formatCurrency(discountAmount)}</span>
                            </div>
                        )}
                        {promoDiscountAmount > 0 && (
                            <div className="flex justify-between text-sm text-indigo-600 font-bold">
                                <span>Promo: {appliedPromotion?.name}</span>
                                <span>-{formatCurrency(promoDiscountAmount)}</span>
                            </div>
                        )}

                        {/* Tax Section */}
                        <div className="mb-4 pb-4 border-b border-gray-200">
                            <div className="flex items-center justify-between mb-2">

                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={taxEnabled}
                                        onChange={(e) => setTaxEnabled(e.target.checked)}
                                        className="w-4 h-4 text-[#313131] border-gray-300 rounded focus:ring-[#313131]"
                                    />
                                    Include Tax (PPN)
                                </label>
                                {taxEnabled && (
                                    <div className="flex items-center gap-1">
                                        <input
                                            type="number"
                                            value={taxRate}
                                            onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                                            className="w-16 px-2 py-1 border border-gray-300 rounded text-sm text-center"
                                            min="0"
                                            max="100"
                                        />
                                        <span className="text-sm text-gray-600">%</span>
                                    </div>
                                )}
                            </div>
                            {taxEnabled && tax > 0 && (
                                <p className="text-xs text-blue-600">
                                    Tax ({taxRate}%): +{formatCurrency(tax)}
                                </p>
                            )}
                        </div>

                        {taxEnabled && tax > 0 && (
                            <div className="flex justify-between text-sm text-blue-600">
                                <span>Tax ({taxRate}%)</span>
                                <span>+{formatCurrency(tax)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-lg font-bold text-gray-900 pt-3 border-t border-gray-200">
                            <span>Total</span>
                            <span>{formatCurrency(total)}</span>
                        </div>
                    </div>

                    <button
                        disabled={cart.length === 0}
                        onClick={() => setShowPaymentModal(true)}
                        className="w-full bg-[#313131] hover:bg-[#535353] text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
                    >
                        Process Payment
                    </button>
                </div>
            </div>


            {/* Payment Modal */}
            {showPaymentModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                            <h2 className="text-xl font-bold">Payment</h2>
                            <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            <div className="text-center py-6 bg-gray-50 rounded-xl mb-6">
                                <p className="text-gray-500 text-sm mb-1">Total Amount Due</p>
                                <p className="text-4xl font-bold text-[#313131]">{formatCurrency(total)}</p>
                            </div>

                            {/* Customer Information (Optional) */}
                            <div className="space-y-4 pb-4 border-b border-gray-200">
                                <div className="flex items-center justify-between">
                                    <label className="block text-sm font-medium text-gray-700">Customer Information (Optional)</label>
                                    {selectedCustomerId && (
                                        <button
                                            onClick={() => {
                                                setSelectedCustomerId(null)
                                                setCustomerName('')
                                                setCustomerPhone('')
                                                setCustomerSearchQuery('')
                                            }}
                                            className="text-xs text-red-600 hover:text-red-700 font-medium"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>

                                {/* Search Customer */}
                                <div className="relative">
                                    <input
                                        type="text"
                                        placeholder="Search customer by name or phone..."
                                        value={customerSearchQuery}
                                        onChange={(e) => setCustomerSearchQuery(e.target.value)}
                                        onFocus={() => customerSearchResults.length > 0 && setShowCustomerDropdown(true)}
                                        disabled={!!selectedCustomerId}
                                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                                    />

                                    {/* Dropdown Results */}
                                    {showCustomerDropdown && customerSearchResults.length > 0 && (
                                        <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                                            {customerSearchResults.map((customer) => (
                                                <button
                                                    key={customer.id}
                                                    onClick={() => {
                                                        setSelectedCustomerId(customer.id)
                                                        setSelectedCustomer(customer)
                                                        setCustomerName(customer.name)
                                                        setCustomerPhone(customer.phone)
                                                        setCustomerSearchQuery(customer.name)
                                                        setShowCustomerDropdown(false)
                                                    }}
                                                    className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-0"
                                                >
                                                    <div className="font-medium text-gray-900">{customer.name}</div>
                                                    <div className="text-sm text-gray-500">{customer.phone}</div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Manual Input for New Customer */}
                                {!selectedCustomerId && (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <input
                                                type="text"
                                                placeholder="New Customer Name"
                                                value={customerName}
                                                onChange={(e) => setCustomerName(e.target.value)}
                                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:border-transparent"
                                            />
                                        </div>
                                        <div>
                                            <input
                                                type="tel"
                                                placeholder="Phone Number"
                                                value={customerPhone}
                                                onChange={(e) => setCustomerPhone(e.target.value)}
                                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131] focus:border-transparent"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Selected Customer Display */}
                                {selectedCustomerId && (
                                    <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                                        <div className="flex items-center gap-2 text-green-700 mb-2">
                                            <CheckCircle size={20} />
                                            <div>
                                                <div className="font-medium">{customerName}</div>
                                                <div className="text-sm">{customerPhone}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between text-sm pt-2 border-t border-green-100">
                                            <div className="text-green-800">
                                                My Points: <b>{selectedCustomer?.loyaltyPoints?.points || 0}</b>
                                            </div>
                                            <div className="text-green-600">
                                                Earn: +{Math.floor(total / 10000)} pts
                                            </div>
                                        </div>

                                        {/* Points Redemption Toggle */}
                                        {(selectedCustomer?.loyaltyPoints?.points || 0) > 0 && (
                                            <div className="mt-3 pt-3 border-t border-green-200">
                                                <label className="flex items-center gap-3 cursor-pointer group">
                                                    <div className="relative">
                                                        <input
                                                            type="checkbox"
                                                            checked={usePoints}
                                                            onChange={(e) => {
                                                                setUsePoints(e.target.checked)
                                                                if (e.target.checked) {
                                                                    // Default use all points or max possible to cover total
                                                                    const maxPointsNeeded = Math.ceil(total / POINTS_CONVERSION_RATE)
                                                                    const available = selectedCustomer.loyaltyPoints.points
                                                                    setPointsToRedeem(Math.min(available, maxPointsNeeded))
                                                                } else {
                                                                    setPointsToRedeem(0)
                                                                }
                                                            }}
                                                            className="sr-only peer"
                                                        />
                                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-green-900">Use Points for Discount</span>
                                                        {usePoints && (
                                                            <span className="text-xs text-green-700">
                                                                Redeeming {pointsToRedeem} points = -{formatCurrency(pointsToRedeem * POINTS_CONVERSION_RATE)}
                                                            </span>
                                                        )}
                                                    </div>
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3">Payment Method</label>
                                <div className="grid grid-cols-2 gap-3">
                                    {['CASH', 'QRIS', 'DEBIT_CARD', 'CREDIT_CARD'].map((method) => (
                                        <button
                                            key={method}
                                            onClick={() => setPaymentMethod(method)}
                                            className={`p-4 rounded-xl border-2 text-sm font-bold transition-all ${paymentMethod === method
                                                ? 'border-[#313131] bg-[#313131] text-white'
                                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                                                }`}
                                        >
                                            {method.replace('_', ' ')}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Simple Cash Calculation UI */}
                            {paymentMethod === 'CASH' && (
                                <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Cash Received</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">Rp</span>
                                        <input
                                            type="number"
                                            value={paymentAmount}
                                            onChange={(e) => setPaymentAmount(e.target.value)}
                                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#313131]"
                                            placeholder="Enter amount..."
                                        />
                                    </div>
                                    {paymentAmount && parseFloat(paymentAmount) >= total && (
                                        <div className="mt-4 p-4 bg-green-50 text-green-700 rounded-xl flex justify-between items-center border border-green-100">
                                            <span className="font-medium">Kembalian:</span>
                                            <span className="font-black text-2xl">{formatCurrency(parseFloat(paymentAmount) - total)}</span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* QRIS Simulation */}
                            {paymentMethod === 'QRIS' && (
                                <div className="text-center space-y-4 p-6 bg-white border-2 border-dashed border-gray-200 rounded-2xl animate-in zoom-in-95 duration-300">
                                    <div className="relative w-48 h-48 mx-auto bg-gray-50 rounded-lg flex items-center justify-center border">
                                        {/* Simulating QRIS Code */}
                                        <div className="absolute inset-0 p-4">
                                            <img
                                                src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=MANUT_POS_PAYMENT"
                                                alt="QRIS Simulation"
                                                className="w-full h-full grayscale opacity-80"
                                            />
                                        </div>
                                        <div className="z-10 bg-white px-3 py-1 rounded-full shadow-sm">
                                            <p className="text-[10px] font-black text-indigo-600">SCAN QRIS</p>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-sm font-bold text-gray-900">Scan to Pay {formatCurrency(total)}</p>
                                        <p className="text-xs text-gray-500">Silakan scan kode QR di atas untuk mulai membayar.</p>
                                    </div>
                                </div>
                            )}

                            {/* Debit/Credit Simulation */}
                            {(paymentMethod === 'DEBIT_CARD' || paymentMethod === 'CREDIT_CARD') && (
                                <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-2xl text-center space-y-3 animate-in fade-in duration-300">
                                    <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center mx-auto text-white shadow-lg shadow-indigo-200">
                                        <CreditCard size={24} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-indigo-900">Swipe/Dip Card</p>
                                        <p className="text-xs text-indigo-700">Silakan proses transaksi pada mesin EDC terminal.</p>
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={handleProcessPayment}
                                className="w-full bg-[#313131] hover:bg-[#535353] text-white py-4 rounded-xl font-bold text-lg shadow-lg mt-4"
                            >
                                Complete Transaction
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Transaction History Modal */}
            {showHistoryModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[80vh] shadow-2xl overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-[#313131] text-white">
                            <h2 className="text-xl font-bold">Transaction History - Today</h2>
                            <button onClick={() => setShowHistoryModal(false)} className="text-white hover:text-gray-300">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {loadingHistory ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="animate-spin mr-2" size={24} />
                                    <span>Loading transactions...</span>
                                </div>
                            ) : transactions.length === 0 ? (
                                <div className="text-center py-12 text-gray-500">
                                    <ShoppingCart size={48} className="mx-auto mb-4 opacity-50" />
                                    <p>No transactions today</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {transactions.map((transaction) => (
                                        <div key={transaction.id} className="border border-gray-200 rounded-xl p-4 hover:border-[#313131] transition-colors">
                                            <div className="flex items-start justify-between mb-3">
                                                <div>
                                                    <div className="font-bold text-lg text-[#313131]">{transaction.transactionNo}</div>
                                                    <div className="text-sm text-gray-500">
                                                        {new Date(transaction.createdAt).toLocaleTimeString('id-ID', {
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-xl text-[#313131]">
                                                        {formatCurrency(Number(transaction.total))}
                                                    </div>
                                                    <div className="text-xs text-gray-500 mt-1">
                                                        {transaction.payment?.method.replace('_', ' ')}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between text-sm">
                                                <div>
                                                    {transaction.customer ? (
                                                        <div className="text-gray-700">
                                                            <span className="font-medium">Customer:</span> {transaction.customer.name}
                                                        </div>
                                                    ) : (
                                                        <div className="text-gray-400">Guest</div>
                                                    )}
                                                </div>
                                                <div className="text-gray-600">
                                                    {transaction.items?.length || 0} item(s)
                                                </div>
                                            </div>

                                            {/* Items List */}
                                            {transaction.items && transaction.items.length > 0 && (
                                                <div className="mt-3 pt-3 border-t border-gray-100">
                                                    <div className="space-y-1">
                                                        {transaction.items.map((item: any, idx: number) => (
                                                            <div key={idx} className="flex justify-between text-sm text-gray-600">
                                                                <span>{item.quantity}x {item.product?.name || 'Product'}</span>
                                                                <span>{formatCurrency(Number(item.subtotal))}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-gray-200 bg-gray-50">
                            <button
                                onClick={() => setShowHistoryModal(false)}
                                className="w-full bg-[#313131] hover:bg-[#535353] text-white py-3 rounded-xl font-bold transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Receipt Print Modal */}
            {showReceiptModal && receiptData && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-[#313131] text-white no-print">
                            <h2 className="text-xl font-bold">Receipt</h2>
                            <button onClick={() => setShowReceiptModal(false)} className="text-white hover:text-gray-300">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Receipt Content - Thermal Printer Style (58mm) */}
                        <div id="receipt-content" className="p-8 bg-white text-gray-900">
                            <div className="text-center mb-6">
                                {storeSettings.receiptHeader && (
                                    <p className="text-[10px] font-bold text-gray-700 uppercase tracking-widest mb-1">{storeSettings.receiptHeader}</p>
                                )}
                                {storeSettings.logoUrl && (
                                    <div className="mb-3 flex justify-center">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={storeSettings.logoUrl} alt="Logo" className="h-16 object-contain" />
                                    </div>
                                )}
                                <h1 className="text-2xl font-bold mb-1 text-gray-900">{storeSettings.name}</h1>
                                <p className="text-sm text-gray-700">{storeSettings.address}</p>
                                <p className="text-sm text-gray-700">Telp: {storeSettings.phone}</p>
                            </div>

                            <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                            <div className="text-sm space-y-1 mb-4 text-gray-800">
                                <div className="flex justify-between">
                                    <span className="text-gray-700">No. Transaksi:</span>
                                    <span className="font-bold text-gray-900">{receiptData.transactionNo}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-700">Tanggal:</span>
                                    <span className="text-gray-800">{receiptData.date}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-700">Waktu:</span>
                                    <span className="text-gray-800">{receiptData.time}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-700">Kasir:</span>
                                    <span className="text-gray-800">Cashier</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-700">Customer:</span>
                                    <span className="text-gray-800">{receiptData.customerName}</span>
                                </div>
                            </div>

                            <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                            {/* Items */}
                            <div className="space-y-2 mb-4 text-gray-800">
                                {receiptData.items.map((item: any, idx: number) => (
                                    <div key={idx}>
                                        <div className="flex justify-between text-sm font-medium text-gray-900">
                                            <span>{item.name}</span>
                                        </div>
                                        <div className="flex justify-between text-sm text-gray-700 ml-4">
                                            <span>{item.quantity} x {formatCurrency(item.price)}</span>
                                            <span>{formatCurrency(item.subtotal)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                            {/* Totals */}
                            <div className="space-y-1 text-sm mb-4 text-gray-800">
                                <div className="flex justify-between text-gray-700">
                                    <span>Subtotal:</span>
                                    <span className="text-gray-900">{formatCurrency(receiptData.subtotal)}</span>
                                </div>
                                {receiptData.discount > 0 && (
                                    <div className="flex justify-between text-green-800 font-medium">
                                        <span>Diskon:</span>
                                        <span>-{formatCurrency(receiptData.discount)}</span>
                                    </div>
                                )}
                                {receiptData.tax > 0 && (
                                    <div className="flex justify-between text-gray-700">
                                        <span>Pajak:</span>
                                        <span className="text-gray-900">{formatCurrency(receiptData.tax)}</span>
                                    </div>
                                )}
                                {receiptData.promoDiscount > 0 && (
                                    <div className="flex justify-between text-indigo-800 font-medium">
                                        <span>Promo ({receiptData.promoName}):</span>
                                        <span>-{formatCurrency(receiptData.promoDiscount)}</span>
                                    </div>
                                )}
                                {receiptData.pointsValue > 0 && (
                                    <div className="flex justify-between text-blue-800 font-medium">
                                        <span>Tukar Poin ({receiptData.pointsRedeemed} pts):</span>
                                        <span>-{formatCurrency(receiptData.pointsValue)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-300 text-gray-900">
                                    <span>TOTAL:</span>
                                    <span>{formatCurrency(receiptData.total)}</span>
                                </div>
                            </div>

                            {/* Points Info on Receipt */}
                            {receiptData.customerName !== 'Guest' && (
                                <div className="text-xs text-center text-gray-500 mt-2">
                                    Poin yang didapat: +{Math.floor(receiptData.total / 10000)}
                                </div>
                            )}

                            <div className="border-t-2 border-dashed border-gray-300 my-2 sm:my-4"></div>

                            {/* Payment Info */}
                            <div className="text-sm mb-4 text-gray-800">
                                {receiptData.paymentMethod === 'CASH' && (
                                    <>
                                        <div className="flex justify-between mb-1 text-gray-700">
                                            <span>TOTAL</span>
                                            <span className="font-bold text-gray-900">{formatCurrency(receiptData.total)}</span>
                                        </div>
                                        <div className="flex justify-between mb-1 text-gray-700">
                                            <span>CASH</span>
                                            <span className="text-gray-900">{formatCurrency(receiptData.cashReceived)}</span>
                                        </div>
                                        <div className="flex justify-between font-bold text-gray-700">
                                            <span>CHANGE</span>
                                            <span className="text-gray-900">{formatCurrency(receiptData.change)}</span>
                                        </div>
                                    </>
                                )}
                                {receiptData.paymentMethod !== 'CASH' && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-700">Payment Method:</span>
                                        <span className="font-medium text-gray-900">{receiptData.paymentMethod.replace('_', ' ')}</span>
                                    </div>
                                )}
                            </div>

                            <div className="border-t-2 border-dashed border-gray-300 my-4"></div>

                            <div className="text-center text-sm text-gray-800">
                                <p className="font-medium mb-2 text-gray-900">{storeSettings.receiptFooter || 'Terima Kasih!'}</p>
                                <p className="text-gray-700">Barang yang sudah dibeli</p>
                                <p className="text-gray-700">tidak dapat ditukar/dikembalikan</p>
                            </div>
                        </div>

                        {/* Print Button */}
                        <div className="p-6 border-t border-gray-200 bg-gray-50 no-print">
                            <div className="flex gap-3">
                                <button
                                    onClick={handlePrintReceipt}
                                    className="flex-1 bg-[#313131] hover:bg-[#535353] text-white py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                                >
                                    <CheckCircle size={20} />
                                    Print Receipt
                                </button>
                                <button
                                    onClick={() => setShowReceiptModal(false)}
                                    className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-xl font-bold transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Print Styles */}
            {/* Table Selector Modal */}
            {showTableSelector && (
                <TableSelector
                    onSelectTable={onSelectTable}
                    onClose={() => setShowTableSelector(false)}
                    selectedTableId={selectedTable?.id}
                />
            )}

            {showModifierModal && selectedProductForModifier && (
                <ProductModifierModal
                    product={selectedProductForModifier}
                    onConfirm={(product, modifiers, finalPrice) => {
                        addProductToCart(product, modifiers, finalPrice)
                    }}
                    onClose={() => {
                        setShowModifierModal(false)
                        setSelectedProductForModifier(null)
                    }}
                />
            )}

            <style jsx global>{`
                @media print {
                    @page {
                        size: 58mm auto;
                        margin: 0;
                    }
                    body {
                        margin: 0;
                        padding: 0;
                        width: 58mm;
                    }
                    body * {
                        visibility: hidden;
                    }
                    #receipt-content,
                    #receipt-content * {
                        visibility: visible;
                    }
                    #receipt-content {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 58mm !important;
                        padding: 2mm 3mm !important;
                        box-sizing: border-box;
                        font-family: 'Courier New', monospace;
                    }
                    #receipt-content .mb-6 {
                        margin-bottom: 3mm !important;
                    }
                    #receipt-content .my-4 {
                        margin-top: 2mm !important;
                        margin-bottom: 2mm !important;
                    }
                    #receipt-content .mb-4 {
                        margin-bottom: 2mm !important;
                    }
                    #receipt-content .space-y-2 > * + * {
                        margin-top: 1mm !important;
                    }
                    #receipt-content h1 {
                        font-size: 16px !important;
                        margin-bottom: 4px !important;
                        font-weight: bold !important;
                    }
                    #receipt-content p {
                        font-size: 11px !important;
                        line-height: 1.4 !important;
                        margin: 2px 0 !important;
                    }
                    #receipt-content div {
                        font-size: 11px !important;
                        line-height: 1.4 !important;
                    }
                    #receipt-content .text-2xl {
                        font-size: 16px !important;
                    }
                    #receipt-content .text-xl {
                        font-size: 14px !important;
                    }
                    #receipt-content .text-sm {
                        font-size: 10px !important;
                    }
                    #receipt-content .text-xs {
                        font-size: 9px !important;
                    }
                    #receipt-content .border-t-2 {
                        border-top: 1px dashed #000 !important;
                        margin: 4px 0 !important;
                    }
                    #receipt-content img {
                        max-height: 30px !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                }
            `}</style>

            {/* Start Shift Modal */}
            {showStartShiftModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden p-8 animate-in zoom-in-95 duration-300">
                        <div className="text-center mb-8">
                            <div className="mx-auto w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-4 text-emerald-600 shadow-lg shadow-emerald-50">
                                <Wallet size={40} />
                            </div>
                            <h2 className="text-3xl font-black text-gray-900 mb-2">Buka Shift</h2>
                            <p className="text-gray-500 font-medium">Masukkan modal awal uang tunai di laci kasir.</p>
                        </div>

                        <form onSubmit={handleStartShift}>
                            <div className="mb-8">
                                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Modal Awal</label>
                                <div className="relative group">
                                    <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 font-black text-xl group-focus-within:text-emerald-600 transition-colors">Rp</span>
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        value={initialCashInput}
                                        onChange={(e) => setInitialCashInput(e.target.value)}
                                        className="w-full pl-16 pr-6 py-5 bg-gray-50 border-2 border-gray-100 rounded-3xl outline-none focus:border-emerald-500 focus:bg-white text-2xl font-black text-gray-900 transition-all shadow-sm"
                                        placeholder="0"
                                        autoFocus
                                    />
                                </div>
                            </div>

                            <div className="mb-8">
                                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Catatan (Optional)</label>
                                <textarea
                                    value={notesInput}
                                    onChange={(e) => setNotesInput(e.target.value)}
                                    className="w-full px-6 py-4 bg-gray-50 border-2 border-gray-100 rounded-3xl outline-none focus:border-emerald-500 focus:bg-white text-lg font-medium text-gray-900 transition-all"
                                    placeholder="Ada catatan untuk shift ini?"
                                />
                            </div>

                            <button
                                disabled={isLoading}
                                type="submit"
                                className="w-full bg-gray-900 hover:bg-black text-white py-5 rounded-3xl font-black text-lg transition-all shadow-xl shadow-gray-200 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 disabled:scale-100"
                            >
                                {isLoading ? <Loader2 className="animate-spin mx-auto" /> : 'Buka Shift Sekarang'}
                            </button>
                            <p className="text-center mt-6 text-xs text-gray-400 font-medium">
                                Anda tidak dapat melakukan transaksi sebelum membuka shift.
                            </p>
                        </form>
                    </div>
                </div>
            )}

            {/* End Shift Modal */}
            {showEndShiftModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[150] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        {closingSummary ? (
                            // SUMMARY VIEW AFTER CLOSING
                            <div className="p-8">
                                <div className="text-center mb-8">
                                    <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 text-blue-600">
                                        <CheckCircle size={32} />
                                    </div>
                                    <h2 className="text-2xl font-black text-gray-900">Shift Ditutup</h2>
                                    <p className="text-gray-500 font-medium">Ringkasan Shift Anda</p>
                                </div>

                                <div className="space-y-4 bg-gray-50 p-6 rounded-3xl border border-gray-100 mb-8 text-sm">
                                    <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                        <span className="font-bold text-gray-500">Modal Awal</span>
                                        <span className="font-black text-gray-900">{formatCurrency(closingSummary.initialCash || 0)}</span>
                                    </div>
                                    <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                        <span className="font-bold text-gray-500">Uang Fisik (Akhir)</span>
                                        <span className="font-black text-gray-900">{formatCurrency(closingSummary.finalCash || 0)}</span>
                                    </div>
                                    {closingSummary.expectedCash && (
                                        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                                            <span className="font-bold text-gray-500">Ekspektasi Kas</span>
                                            <span className="font-black text-gray-900">{formatCurrency(closingSummary.expectedCash)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center pt-2">
                                        <span className="font-bold text-gray-900">Selisih</span>
                                        <span className={`font-black px-3 py-1 rounded-lg ${Number(closingSummary.difference || 0) >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                                            {Number(closingSummary.difference || 0) > 0 ? '+' : ''}{formatCurrency(closingSummary.difference || 0)}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => {
                                        setClosingSummary(null)
                                        setShowEndShiftModal(false)
                                        router.refresh() // Or maybe logout?
                                    }}
                                    className="w-full bg-gray-900 hover:bg-black text-white py-4 rounded-2xl font-black transition-all"
                                >
                                    Selesai & Keluar
                                </button>
                            </div>
                        ) : (
                            // INPUT FORM
                            <div>
                                <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                                    <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                                        <Lock size={20} className="text-gray-400" /> Tutup Shift
                                    </h2>
                                    <button onClick={() => setShowEndShiftModal(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                                        <X size={20} className="text-gray-500" />
                                    </button>
                                </div>
                                <form onSubmit={handleEndShift} className="p-8">
                                    <div className="mb-8">
                                        <div className="bg-yellow-50 border border-yellow-100 rounded-2xl p-4 mb-6 flex gap-3 text-yellow-800 text-sm font-medium">
                                            <div className="mt-1"><Clock size={16} /></div>
                                            <p>Pastikan Anda telah menghitung seluruh uang tunai yang ada di laci kasir (termasuk modal awal) sebelum menutup shift.</p>
                                        </div>

                                        <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Total Uang Tunai di Laci</label>
                                        <div className="relative group">
                                            <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 font-black text-xl">Rp</span>
                                            <input
                                                type="number"
                                                required
                                                min="0"
                                                value={finalCashInput}
                                                onChange={(e) => setFinalCashInput(e.target.value)}
                                                className="w-full pl-16 pr-6 py-5 bg-white border-2 border-gray-100 rounded-3xl outline-none focus:border-red-500 focus:ring-4 focus:ring-red-50 text-2xl font-black text-gray-900 transition-all"
                                                placeholder="0"
                                                autoFocus
                                            />
                                        </div>
                                    </div>

                                    <div className="flex gap-4">
                                        <button
                                            type="button"
                                            onClick={() => setShowEndShiftModal(false)}
                                            className="flex-1 py-4 text-gray-600 font-bold hover:bg-gray-50 rounded-2xl transition-colors"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            disabled={isLoading}
                                            type="submit"
                                            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-black shadow-lg shadow-red-200 transition-all flex items-center justify-center gap-2"
                                        >
                                            {isLoading ? <Loader2 className="animate-spin" /> : 'Tutup Shift'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Promotion Selector Modal */}
            {showPromoModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-white rounded-2xl shadow-sm text-indigo-600 border border-gray-100">
                                    <Ticket size={24} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-black text-gray-900">Promo & Voucher</h3>
                                    <p className="text-gray-500 text-xs font-medium">Klik untuk terapkan ke transaksi ini.</p>
                                </div>
                            </div>
                            <button onClick={() => setShowPromoModal(false)} className="p-2 hover:bg-white hover:shadow-md rounded-full transition-all">
                                <X size={24} className="text-gray-400" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4">
                            {activePromotions.length === 0 ? (
                                <div className="text-center py-12">
                                    <Ticket size={48} className="mx-auto text-gray-200 mb-4" />
                                    <p className="text-gray-400 font-bold">Tidak ada promo aktif saat ini.</p>
                                </div>
                            ) : (
                                activePromotions.map((promo) => {
                                    const isEligible = !promo.minPurchase || subtotal >= Number(promo.minPurchase)
                                    const isApplied = appliedPromotion?.id === promo.id

                                    return (
                                        <button
                                            key={promo.id}
                                            disabled={!isEligible}
                                            onClick={() => {
                                                setAppliedPromotion({ ...promo, isManualSelection: true })
                                                setPromoManuallyRemoved(false)
                                                setShowPromoModal(false)
                                                toast.success(`${promo.name} diterapkan`)
                                            }}
                                            className={`w-full text-left p-5 rounded-[1.5rem] border-2 transition-all relative overflow-hidden group ${isApplied
                                                ? 'border-indigo-600 bg-indigo-50/50'
                                                : isEligible
                                                    ? 'border-gray-100 bg-white hover:border-indigo-200 hover:shadow-lg'
                                                    : 'border-gray-50 bg-gray-50/50 grayscale opacity-40 cursor-not-allowed'
                                                }`}
                                        >
                                            <div className="flex justify-between items-start mb-2 relative z-10">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tight ${promo.type === 'VOUCHER' ? 'bg-purple-100 text-purple-600' : 'bg-orange-100 text-orange-600'
                                                            }`}>
                                                            {promo.type.replace('_', ' ')}
                                                        </span>
                                                        {isApplied && (
                                                            <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tight">
                                                                DITERAPKAN
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h4 className="font-black text-gray-900 group-hover:text-indigo-600 transition-colors uppercase tracking-tight">
                                                        {promo.name}
                                                    </h4>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-lg font-black text-indigo-600">
                                                        {promo.discountType === 'PERCENTAGE' ? `${promo.discountValue}%` : formatCurrency(Number(promo.discountValue))}
                                                    </p>
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase">OFF</p>
                                                </div>
                                            </div>

                                            <p className="text-xs text-gray-500 font-medium line-clamp-1 relative z-10">
                                                {promo.description || 'Gunakan diskon ini untuk belanja lebih hemat.'}
                                            </p>

                                            {!isEligible && (
                                                <p className="mt-3 text-[10px] font-bold text-red-500 flex items-center gap-1.5 bg-red-50 p-2 rounded-xl border border-red-100 relative z-10">
                                                    <X size={12} />
                                                    Min. Belanja: {formatCurrency(Number(promo.minPurchase || 0))}
                                                    (Kurang {formatCurrency(Number(promo.minPurchase || 0) - subtotal)})
                                                </p>
                                            )}

                                            {promo.type === 'VOUCHER' && (
                                                <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity rotate-12">
                                                    <Ticket size={120} />
                                                </div>
                                            )}
                                        </button>
                                    )
                                })
                            )}
                        </div>

                        <div className="p-8 border-t border-gray-100 bg-gray-50/50">
                            <button
                                onClick={() => setShowPromoModal(false)}
                                className="w-full bg-[#313131] hover:bg-black text-white py-4 rounded-2xl font-black transition-all shadow-xl shadow-gray-200"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
