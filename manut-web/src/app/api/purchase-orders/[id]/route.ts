
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'


export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(req)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params
        const poId = parseInt(id)

        const po = await prisma.purchaseOrder.findUnique({
            where: {
                id: poId,
                storeId: user.storeId
            },
            include: {
                supplier: true,
                createdByUser: { select: { name: true } },
                items: {
                    include: {
                        product: true
                    }
                }
            }
        })

        if (!po) return NextResponse.json({ error: 'PO not found' }, { status: 404 })

        return NextResponse.json({ success: true, data: po })

    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(req)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params
        const poId = parseInt(id)
        const body = await req.json()
        const { status } = body

        // Fetch current PO status to prevent illegal transitions
        const currentPO = await prisma.purchaseOrder.findUnique({
            where: { id: poId, storeId: user.storeId },
            include: { items: true }
        })

        if (!currentPO) return NextResponse.json({ error: 'PO not found' }, { status: 404 })

        // Logic for Receiving Goods
        if (status === 'RECEIVED' && currentPO.status !== 'RECEIVED') {
            await prisma.$transaction(async (tx: any) => {
                // 1. Update PO Status
                await tx.purchaseOrder.update({
                    where: { id: poId },
                    data: {
                        status: 'RECEIVED',
                        receivedDate: new Date()
                    }
                })

                // 2. Loop items to update inventory
                for (const item of currentPO.items) {
                    // Update Inventory
                    const inventory = await tx.inventory.findFirst({
                        where: {
                            storeId: user.storeId!,
                            productId: item.productId
                        }
                    })

                    if (inventory) {
                        await tx.inventory.update({
                            where: { id: inventory.id },
                            data: { quantity: { increment: item.quantity } }
                        })
                    } else {
                        // Create inventory if not exists
                        await tx.inventory.create({
                            data: {
                                storeId: user.storeId!,
                                productId: item.productId,
                                quantity: item.quantity,
                                minStock: 5 // Default
                            }
                        })
                    }

                    // 3. Create Stock Movement Log
                    await tx.stockMovement.create({
                        data: {
                            storeId: user.storeId!,
                            productId: item.productId,
                            type: 'RESTOCK',
                            quantity: item.quantity,
                            balanceAfter: (inventory ? inventory.quantity : 0) + item.quantity,
                            reference: currentPO.poNumber,
                            notes: `PO Received from ${currentPO.supplierId}`,
                            createdBy: user.id
                        }
                    })
                }
            })

            return NextResponse.json({ success: true, message: 'Barang diterima dan stok diperbarui' })
        }

        // Normal Status Update (Draft -> Ordered, or Cancel)
        const updatedPO = await prisma.purchaseOrder.update({
            where: { id: poId },
            data: { status }
        })

        return NextResponse.json({ success: true, data: updatedPO })

    } catch (error) {
        console.error('Update PO Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser(req)
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { id } = await params
        const poId = parseInt(id)

        // Only allow deleting Drafts
        const po = await prisma.purchaseOrder.findUnique({ where: { id: poId } })
        if (!po) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        if (po.status !== 'DRAFT') {
            return NextResponse.json({ error: 'Hanya PO Draft yang bisa dihapus' }, { status: 400 })
        }

        await prisma.purchaseOrder.delete({
            where: { id: poId }
        })

        return NextResponse.json({ success: true })

    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}

