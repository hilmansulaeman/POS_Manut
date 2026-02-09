import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { parsePaginationParams, createPaginatedResponse } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

const expenseSchema = z.object({
    category: z.enum(['OPERATIONAL', 'SALARY', 'MAINTENANCE', 'SUPPLIES', 'MARKETING', 'OTHER']),
    amount: z.number().positive('Jumlah harus lebih dari 0'),
    notes: z.string().optional(),
    receiptUrl: z.string().optional().nullable(),
    date: z.string().optional()
})

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const { skip, take, page, limit } = parsePaginationParams(searchParams)

        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')
        const category = searchParams.get('category')

        const where: any = {
            storeId: user.storeId
        }

        if (category) {
            where.category = category
        }

        if (startDate) {
            where.date = { ...where.date, gte: new Date(startDate) }
        }
        if (endDate) {
            const end = new Date(endDate)
            end.setHours(23, 59, 59, 999)
            where.date = { ...where.date, lte: end }
        }

        const [expenses, total] = await Promise.all([
            prisma.expense.findMany({
                where,
                include: {
                    user: { select: { id: true, name: true } }
                },
                orderBy: { date: 'desc' },
                skip,
                take
            }),
            prisma.expense.count({ where })
        ])

        return NextResponse.json({
            success: true,
            ...createPaginatedResponse(expenses, total, page, limit)
        })

    } catch (error) {
        console.error('Get expenses error:', error)
        return NextResponse.json({ error: 'Failed' }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const validated = expenseSchema.parse(body)

        const expense = await prisma.expense.create({
            data: {
                storeId: user.storeId!,
                userId: user.id,
                category: validated.category,
                amount: validated.amount,
                notes: validated.notes,
                receiptUrl: validated.receiptUrl,
                date: validated.date ? new Date(validated.date) : new Date()
            }
        })

        return NextResponse.json({ success: true, data: expense })
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Create expense error:', error)
        return NextResponse.json({ error: 'Failed' }, { status: 500 })
    }
}
