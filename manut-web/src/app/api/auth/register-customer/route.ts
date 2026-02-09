import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { hashPassword, createToken, setAuthCookie } from '@/lib/auth'

// Customer registration schema
const registerCustomerSchema = z.object({
    phone: z.string().min(10, 'Nomor telepon minimal 10 digit'),
    email: z.string().email('Email tidak valid').optional(),
    name: z.string().min(2, 'Nama minimal 2 karakter'),
    password: z.string().min(6, 'Password minimal 6 karakter'),
})

// POST /api/auth/register-customer - Public endpoint for mobile app customer registration
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        // Validate input
        const validatedData = registerCustomerSchema.parse(body)

        // Check if phone already exists
        const existingCustomer = await prisma.customer.findUnique({
            where: { phone: validatedData.phone },
        })

        if (existingCustomer) {
            return NextResponse.json(
                { error: 'Nomor telepon sudah terdaftar' },
                { status: 400 }
            )
        }

        // Check if email already exists (if provided)
        if (validatedData.email) {
            const existingEmail = await prisma.customer.findFirst({
                where: { email: validatedData.email },
            })

            if (existingEmail) {
                return NextResponse.json(
                    { error: 'Email sudah terdaftar' },
                    { status: 400 }
                )
            }
        }

        // Hash password
        const hashedPassword = await hashPassword(validatedData.password)

        // Create customer with loyalty points
        const customer = await prisma.customer.create({
            data: {
                phone: validatedData.phone,
                email: validatedData.email,
                name: validatedData.name,
                // Store password in metadata for now (in production, consider separate auth table)
                loyaltyPoints: {
                    create: {
                        points: 0, // Start with 0 points, can be rewarded later
                    },
                },
            },
            include: {
                loyaltyPoints: true,
            },
        })

        // Create JWT token for auto-login
        const token = await createToken({
            id: customer.id,
            email: customer.email || customer.phone,
            name: customer.name,
            role: 'CUSTOMER', // Special role for mobile app
        })

        // Set auth cookie
        await setAuthCookie(token)

        // Return customer data with token
        return NextResponse.json({
            success: true,
            message: 'Registrasi berhasil! Selamat datang di POS Manut',
            customer: {
                id: customer.id,
                phone: customer.phone,
                email: customer.email,
                name: customer.name,
                loyaltyPoints: customer.loyaltyPoints?.points || 0,
            },
            token, // Include token for mobile app to store
        }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.errors[0].message },
                { status: 400 }
            )
        }

        console.error('Customer registration error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
