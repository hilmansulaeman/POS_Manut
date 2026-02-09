import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
// import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { parsePaginationParams, createPaginatedResponse } from '@/lib/api-helpers'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Product schema validation
const createProductSchema = z.object({
    sku: z.string().min(1, 'SKU harus diisi'),
    name: z.string().min(1, 'Nama produk harus diisi'),
    description: z.string().optional(),
    price: z.number().positive('Harga harus lebih dari 0'),
    categoryId: z.number().int('Category ID harus berupa number'),
    imageUrl: z.string().optional().or(z.literal('')),
    isActive: z.boolean().optional(),
    modifierGroups: z.array(z.object({
        name: z.string(),
        minSelect: z.number().default(0),
        maxSelect: z.number().default(1),
        options: z.array(z.object({
            name: z.string(),
            price: z.number().default(0)
        }))
    })).optional()
})

// GET /api/products
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const { skip, take, page, limit } = parsePaginationParams(searchParams)

        const search = searchParams.get('search') || ''
        const categoryId = searchParams.get('categoryId')
        const isActive = searchParams.get('isActive')

        const where: any = {}

        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ]
        }

        if (categoryId) {
            where.categoryId = parseInt(categoryId)
        }

        if (isActive !== null) {
            where.isActive = isActive === 'true'
        }

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                include: {
                    category: {
                        select: { id: true, name: true, slug: true },
                    },
                    inventory: {
                        select: {
                            quantity: true,
                            storeId: true,
                            store: { select: { name: true } },
                        },
                    },
                    modifierGroups: {
                        include: {
                            options: true
                        }
                    }
                },
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.product.count({ where }),
        ])

        if (products.length > 0) {
            console.log('DEBUG First Product:', JSON.stringify(products[0], null, 2))
            console.log('DEBUG Modifier Groups:', JSON.stringify(products[0].modifierGroups, null, 2))
        } else {
            console.log('DEBUG No products found')
        }

        const response = createPaginatedResponse(products, total, page, limit)

        return NextResponse.json({ success: true, ...response })
    } catch (error) {
        console.error('Get products error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}

// POST /api/products
export async function POST(request: NextRequest) {
    try {
        const currentUser = await getCurrentUser(request)
        if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        if (!['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(currentUser.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const body = await request.json()
        const validatedData = createProductSchema.parse(body)

        const existingProduct = await prisma.product.findUnique({
            where: { sku: validatedData.sku },
        })

        if (existingProduct) {
            return NextResponse.json({ error: 'SKU sudah digunakan' }, { status: 400 })
        }

        const product = await prisma.product.create({
            data: {
                sku: validatedData.sku,
                name: validatedData.name,
                description: validatedData.description,
                price: validatedData.price,
                store: { connect: { id: currentUser.storeId! } },
                category: { connect: { id: validatedData.categoryId } },
                imageUrl: validatedData.imageUrl || null,
                isActive: validatedData.isActive ?? true,
                modifierGroups: validatedData.modifierGroups ? {
                    create: validatedData.modifierGroups.map(group => ({
                        name: group.name,
                        minSelect: group.minSelect,
                        maxSelect: group.maxSelect,
                        options: {
                            create: group.options.map(opt => ({
                                name: opt.name,
                                price: opt.price
                            }))
                        }
                    }))
                } : undefined
            },
            include: {
                category: true,
                modifierGroups: {
                    include: { options: true }
                }
            },
        })

        return NextResponse.json({ success: true, data: product, message: 'Produk berhasil dibuat' }, { status: 201 })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Create product error:', error)
        return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
    }
}
