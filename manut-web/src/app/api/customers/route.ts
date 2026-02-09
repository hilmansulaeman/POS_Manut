import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { parsePaginationParams, createPaginatedResponse } from '@/lib/api-helpers'

// Customer schema
const createCustomerSchema = z.object({
    phone: z.string().min(10, 'Nomor telepon minimal 10 digit'),
    email: z.string().email('Email tidak valid').optional(),
    name: z.string().min(2, 'Nama minimal 2 karakter'),
})

// GET /api/customers - List customers
export async function GET(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const { searchParams } = new URL(request.url)
        const { skip, take, page, limit } = parsePaginationParams(searchParams)

        const search = searchParams.get('search') || ''

        // Build where clause
        const where: any = {}

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search } },
                { email: { contains: search, mode: 'insensitive' } },
            ]
        }

        // Get customers with pagination
        const [customers, total] = await Promise.all([
            prisma.customer.findMany({
                where,
                include: {
                    loyaltyPoints: true,
                    _count: {
                        select: { transactions: true },
                    },
                },
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.customer.count({ where }),
        ])

        const response = createPaginatedResponse(customers, total, page, limit)

        return NextResponse.json({
            success: true,
            ...response,
        })
    } catch (error) {
        console.error('Get customers error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}

// POST /api/customers - Create customer
export async function POST(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)

        if (!currentUser) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const body = await request.json()

        // Validate input
        const validatedData = createCustomerSchema.parse(body)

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

        // Create customer with loyalty points
        const customer = await prisma.customer.create({
            data: {
                ...validatedData,
                loyaltyPoints: {
                    create: {
                        points: 0,
                    },
                },
            },
            include: {
                loyaltyPoints: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: customer,
            message: 'Customer berhasil dibuat',
        }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.errors[0].message },
                { status: 400 }
            )
        }

        console.error('Create customer error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan server' },
            { status: 500 }
        )
    }
}
