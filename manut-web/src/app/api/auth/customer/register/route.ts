import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { z } from 'zod'
import { hashPassword, createToken, JWTPayload } from '@/lib/auth'

const registerSchema = z.object({
    name: z.string().min(2, 'Nama minimal 2 karakter'),
    email: z.string().email('Email tidak valid').optional(),
    phone: z.string().min(10, 'Nomor telepon minimal 10 digit'),
    password: z.string().min(6, 'Password minimal 6 karakter'),
})

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const validatedData = registerSchema.parse(body)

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

        const hashedPassword = await hashPassword(validatedData.password)

        // Create customer with loyalty points initialized
        const customer = await prisma.customer.create({
            data: {
                name: validatedData.name,
                email: validatedData.email,
                phone: validatedData.phone,
                password: hashedPassword,
                loyaltyPoints: {
                    create: {
                        points: 0,
                    },
                },
            },
        })

        // Auto-login (Create session)
        const token = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
        const expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + 30)

        // Simpan session
        await prisma.customerSession.create({
            data: {
                customerId: customer.id,
                token,
                deviceInfo: 'Mobile Register',
                expiresAt,
                ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                customer: {
                    id: customer.id,
                    name: customer.name,
                    phone: customer.phone,
                    email: customer.email,
                },
                token
            },
            message: 'Registrasi berhasil',
        }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.errors[0].message },
                { status: 400 }
            )
        }

        console.error('Register customer error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
