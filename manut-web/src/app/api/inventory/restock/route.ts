import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const restockSchema = z.object({
    items: z.array(z.object({
        productId: z.number(),
        quantity: z.number().min(1, 'Jumlah harus minimal 1'),
        costPrice: z.number().min(0).optional(),
        supplierId: z.number().optional().nullable(),
        notes: z.string().optional()
    })).min(1, 'Minimal 1 item harus direstock')
})

// POST /api/inventory/restock - Add stock
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)

        // Asumsi: Staff juga boleh bantu restock kalau diperbolehkan, tapi defaultnya Admin/Manager
        // Mari kita batasi ke MANAGER dan ADMIN, SUPER_ADMIN
        if (!user || !['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
            return NextResponse.json({ error: 'Unauthorized - Manager access required' }, { status: 403 })
        }

        const storeId = user.storeId
        if (!storeId) {
            return NextResponse.json({ error: 'User tidak terikat toko' }, { status: 400 })
        }

        const body = await request.json()
        const validatedData = restockSchema.parse(body)

        // Use transaction
        await prisma.$transaction(async (tx) => {
            const now = Date.now()
            for (const item of validatedData.items) {
                // 1. Update Inventory Quantity (Upsert)
                const updatedInventory = await tx.inventory.upsert({
                    where: {
                        productId_storeId: {
                            productId: item.productId,
                            storeId: storeId
                        }
                    },
                    update: {
                        quantity: { increment: item.quantity }
                    },
                    create: {
                        productId: item.productId,
                        storeId: storeId,
                        quantity: item.quantity,
                        minStock: 10
                    }
                })

                // 2. Update Product Cost Price (Only if provided and valid)
                if (item.costPrice !== undefined && item.costPrice > 0) {
                    await tx.product.update({
                        where: { id: item.productId },
                        data: { costPrice: item.costPrice }
                    })
                }

                // 3. Log Stock Movement
                await tx.stockMovement.create({
                    data: {
                        storeId: storeId,
                        productId: item.productId,
                        type: 'RESTOCK',
                        quantity: item.quantity,
                        balanceAfter: updatedInventory.quantity,
                        reference: `RESTOCK-${now}`,
                        notes: item.notes,
                        supplierId: item.supplierId,
                        createdBy: user.id
                    }
                })
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Restock berhasil disimpan'
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('Validation error:', error.errors)
            return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
        }
        console.error('Restock error:', error)
        return NextResponse.json({ error: 'Gagal melakukan restock' }, { status: 500 })
    }
}
