import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { createToken, setAuthCookie } from '@/lib/auth'

// Customer login schema
const loginCustomerSchema = z.object({
    email: z.string().email('Format email tidak valid'),
})

// POST /api/auth/login-customer - Login for mobile app customers
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        // Validate input
        const validatedData = loginCustomerSchema.parse(body)

        // Find customer by email
        // Note: email is not unique in schema currently, so we use findFirst. 
        // Ideally email should be unique if used for login.
        const customer = await prisma.customer.findFirst({
            where: { email: validatedData.email },
            include: {
                loyaltyPoints: true,
                _count: {
                    select: { transactions: true },
                },
            },
        })

        if (!customer) {
            return NextResponse.json(
                { error: 'Email tidak terdaftar' },
                { status: 404 }
            )
        }

        // Create JWT token
        const token = await createToken({
            id: customer.id,
            email: customer.email || customer.phone,
            name: customer.name,
            role: 'CUSTOMER',
        })

        // Set auth cookie
        await setAuthCookie(token)

        // Return customer data
        return NextResponse.json({
            success: true,
            message: 'Login berhasil',
            customer: {
                id: customer.id,
                phone: customer.phone,
                email: customer.email,
                name: customer.name,
                loyaltyPoints: customer.loyaltyPoints?.points || 0,
                totalTransactions: customer._count.transactions,
            },
            token,
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.issues[0].message },
                { status: 400 }
            )
        }

        if (error instanceof SyntaxError) {
            return NextResponse.json(
                { error: 'Request body tidak valid. Kirim JSON dengan field "email"' },
                { status: 400 }
            )
        }

        console.error('Customer login error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
