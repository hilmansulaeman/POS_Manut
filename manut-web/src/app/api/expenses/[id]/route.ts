import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
    try {
        const user = await getCurrentUser(request)
        // Hanya SUPER_ADMIN, ADMIN, MANAGER yang boleh hapus
        if (!user || !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const id = parseInt(params.id)

        // Check ownership/store
        const expense = await prisma.expense.findUnique({ where: { id } })
        if (!expense) return NextResponse.json({ error: 'Not found' }, { status: 404 })

        if (expense.storeId !== user.storeId) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        await prisma.expense.delete({ where: { id } })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Delete expense error:', error)
        return NextResponse.json({ error: 'Failed' }, { status: 500 })
    }
}
