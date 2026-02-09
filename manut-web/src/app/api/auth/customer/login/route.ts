import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { z } from 'zod'

const loginSchema = z.object({
    phone: z.string().min(10),
    deviceInfo: z.string().optional(),
})

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { phone, deviceInfo } = loginSchema.parse(body)

        const customer = await prisma.customer.findUnique({
            where: { phone },
        })

        if (!customer) {
            return NextResponse.json(
                { error: 'Nomor telepon tidak terdaftar' },
                { status: 404 }
            )
        }

        if (customer.isBlocked) {
            return NextResponse.json(
                { error: 'Akun anda telah diblokir. Hubungi admin.' },
                { status: 403 }
            )
        }

        // Generate simple session token
        const token = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`

        // Expiry 30 days
        const expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + 30)

        const session = await prisma.customerSession.create({
            data: {
                customerId: customer.id,
                token,
                deviceInfo: deviceInfo || 'Unknown Device',
                expiresAt,
                ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
            },
        })

        return NextResponse.json({
            success: true,
            data: {
                token: session.token,
                customer: {
                    id: customer.id,
                    name: customer.name,
                    phone: customer.phone,
                    email: customer.email,
                }
            },
            message: 'Login berhasil',
        })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Customer login error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
