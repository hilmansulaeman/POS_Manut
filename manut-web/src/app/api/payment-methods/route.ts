import { NextResponse } from 'next/server'

// GET /api/payment-methods - List available payment methods
export async function GET() {
    try {
        const paymentMethods = [
            {
                id: 'CASH',
                name: 'Cash',
                description: 'Pembayaran tunai',
                isActive: true,
                icon: '💵',
            },
            {
                id: 'DEBIT_CARD',
                name: 'Debit Card',
                description: 'Kartu debit',
                isActive: true,
                icon: '💳',
            },
            {
                id: 'CREDIT_CARD',
                name: 'Credit Card',
                description: 'Kartu kredit',
                isActive: true,
                icon: '💳',
            },
            {
                id: 'E_WALLET',
                name: 'E-Wallet',
                description: 'Dompet digital (GoPay, OVO, DANA)',
                isActive: true,
                icon: '📱',
            },
            {
                id: 'BANK_TRANSFER',
                name: 'Bank Transfer',
                description: 'Transfer bank',
                isActive: true,
                icon: '🏦',
            },
            {
                id: 'QRIS',
                name: 'QRIS',
                description: 'QRIS - Dummy Payment Gateway',
                isActive: true,
                icon: '📲',
                isDummy: true,
            },
        ]

        return NextResponse.json({
            success: true,
            data: paymentMethods,
        })
    } catch (error) {
        console.error('Get payment methods error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch payment methods' },
            { status: 500 }
        )
    }
}
