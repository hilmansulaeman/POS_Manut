import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const supplierSchema = z.object({
    name: z.string().min(1, 'Nama supplier wajib diisi'),
    contactName: z.string().optional().nullable(),
    email: z.string().email('Email tidak valid').optional().nullable().or(z.literal('')),
    phone: z.string().optional().nullable(),
    address: z.string().optional().nullable(),
    isActive: z.boolean().default(true),
})

// GET /api/suppliers - List all suppliers
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const suppliers = await prisma.supplier.findMany({
            where: {
                storeId: user.storeId,
            },
            orderBy: {
                name: 'asc',
            },
        })

        return NextResponse.json({ success: true, data: suppliers })
    } catch (error) {
        console.error('Fetch suppliers error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// POST /api/suppliers - Create new supplier
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user || !user.storeId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only Admin/Manager can manage suppliers
        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user.role)) {
            return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
        }

        const body = await request.json()
        const validatedData = supplierSchema.parse(body)

        const supplier = await prisma.supplier.create({
            data: {
                ...validatedData,
                storeId: user.storeId,
            },
        })

        return NextResponse.json({
            success: true,
            data: supplier,
            message: 'Supplier berhasil ditambahkan'
        }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
        }
        console.error('Create supplier error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
