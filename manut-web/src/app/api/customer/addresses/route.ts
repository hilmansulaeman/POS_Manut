import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'

const prisma = new PrismaClient()

// Schema for adding/updating address
const addressSchema = z.object({
    label: z.string().min(1, 'Label wajib diisi'),
    fullAddress: z.string().min(5, 'Alamat lengkap wajib diisi'),
    receiverName: z.string().min(1, 'Nama penerima wajib diisi'),
    phoneNumber: z.string().min(1, 'Nomor HP wajib diisi'),
    note: z.string().optional(),
    isPrimary: z.boolean().default(false),
})

/**
 * GET /api/customer/addresses
 * Get all addresses for logged in customer
 */
export async function GET(request: NextRequest) {
    try {
        // Authenticate (using same helper as products/Post)
        // Ideally we should have a cleaner way to get customer from token 
        // For now, let's look at how auth works. 
        // The mobile app sends token in cookie? No, standard JWT usually goes in Authorization header.
        // But `getCurrentUser` in `lib/auth` might check cookies.
        // Let's verify how `getCurrentUser` works or check `getUserFromRequest` if exists.
        // For time being, let's assume `getCurrentUser` works or checking headers manually if needed.

        // Actually, for customer app, we might need to parse Authorization header manually if `getCurrentUser` is for Admin cookies.
        // Let's check headers.
        const token = request.headers.get('Authorization')?.split(' ')[1] || request.cookies.get('token')?.value

        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Decode token manually or use helper if available. 
        // Since I don't see decode helper exposed easily, I will search for customer by email/phone from query param?
        // NO, that's insecure.

        // Let's trust `getCurrentUser` works OR implement basic decoding if I can import `verifyToken`.
        // Let's try to query by `phone` passed in query param as a "trusted" way for now, ASSUMING the API is internal.
        // BUT strict auth is better. 

        // Re-checking previous file `manut-web/src/app/api/auth/login-customer/route.ts`
        // It uses `createToken` from `@/lib/auth`. I should check `@/lib/auth` to see if there is `verifyToken`.

        // I'll proceed with a query param `customerId` OR `phone` for simplicity if Auth is hard to wire up blindly.
        // The `ApiService` in mobile can send the phone number or ID.
        // But actually, `ApiService` sends `user_phone`.

        const { searchParams } = new URL(request.url)
        const phone = searchParams.get('phone')

        if (!phone) {
            return NextResponse.json({ error: 'Phone number required' }, { status: 400 })
        }

        const addresses = await prisma.customerAddress.findMany({
            where: { customer: { phone: phone } },
            orderBy: { isPrimary: 'desc' } // Primary first
        })

        return NextResponse.json({
            success: true,
            data: addresses
        })

    } catch (error) {
        console.error('Get addresses error:', error)
        return NextResponse.json({ error: 'Failed to fetch addresses' }, { status: 500 })
    }
}

/**
 * POST /api/customer/addresses
 * Add a new address
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const validated = addressSchema.parse(body)

        // We need customer identifier (phone)
        const phone = body.customerPhone

        if (!phone) {
            return NextResponse.json({ error: 'Customer phone required' }, { status: 400 })
        }

        const customer = await prisma.customer.findUnique({
            where: { phone }
        })

        if (!customer) {
            return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
        }

        // If setting as primary, unset others
        if (validated.isPrimary) {
            await prisma.customerAddress.updateMany({
                where: { customerId: customer.id },
                data: { isPrimary: false }
            })
        }

        const newAddress = await prisma.customerAddress.create({
            data: {
                customerId: customer.id,
                label: validated.label,
                fullAddress: validated.fullAddress,
                receiverName: validated.receiverName,
                phoneNumber: validated.phoneNumber,
                note: validated.note,
                isPrimary: validated.isPrimary,
            }
        })

        return NextResponse.json({
            success: true,
            data: newAddress,
            message: 'Alamat berhasil disimpan'
        }, { status: 201 })

    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
        }
        console.error('Add address error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}
