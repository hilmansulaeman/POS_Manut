import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

const updateStoreSchema = z.object({
  name: z.string().min(1, 'Store name is required'),
  address: z.string().optional(),
  phone: z.string().optional(),
  logoUrl: z.string().optional().nullable(),
  receiptHeader: z.string().optional().nullable(),
  receiptFooter: z.string().optional().nullable(),
  taxRate: z.number().min(0).max(100).optional(),
  taxEnabled: z.boolean().optional(),
  currencySymbol: z.string().optional(),
  currencyCode: z.string().optional(),
})

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user || !user.storeId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const store = await prisma.store.findUnique({
      where: { id: user.storeId }
    })

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: store })
  } catch (error) {
    console.error('Get store settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user || !user.storeId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only Manager/Admin can update settings? Let's restrict to MANAGER+
    if (!['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    const body = await request.json()
    const validated = updateStoreSchema.parse(body)

    const updatedStore = await prisma.store.update({
      where: { id: user.storeId },
      data: {
        name: validated.name,
        address: validated.address,
        phone: validated.phone,
        logoUrl: validated.logoUrl,
        receiptHeader: validated.receiptHeader,
        receiptFooter: validated.receiptFooter,
        taxRate: validated.taxRate,
        taxEnabled: validated.taxEnabled,
        currencySymbol: validated.currencySymbol,
        currencyCode: validated.currencyCode,
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedStore,
      message: 'Store settings updated successfully'
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
    }
    console.error('Update store settings error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
