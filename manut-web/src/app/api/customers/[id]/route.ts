import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/db'

// Schema for customer update
const updateCustomerSchema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phone: z.string().min(10).optional(),
})

// PUT /api/customers/:id - Update customer profile
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params
        const customerId = parseInt(id)
        const body = await request.json()

        // Validate input
        const validatedData = updateCustomerSchema.parse(body)

        // Check if customer exists
        const customer = await prisma.customer.findUnique({
            where: { id: customerId },
        })

        if (!customer) {
            return NextResponse.json(
                { error: 'Customer not found' },
                { status: 404 }
            )
        }

        // Check if phone is being updated and already exists
        if (validatedData.phone && validatedData.phone !== customer.phone) {
            const existingPhone = await prisma.customer.findUnique({
                where: { phone: validatedData.phone },
            })

            if (existingPhone) {
                return NextResponse.json(
                    { error: 'Phone number already registered' },
                    { status: 400 }
                )
            }
        }

        // Update customer
        const updatedCustomer = await prisma.customer.update({
            where: { id: customerId },
            data: validatedData,
            include: {
                loyaltyPoints: true,
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedCustomer,
            message: 'Customer profile updated successfully',
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: error.issues[0].message },
                { status: 400 }
            )
        }

        console.error('Update customer error:', error)
        return NextResponse.json(
            { error: 'Failed to update customer' },
            { status: 500 }
        )
    }
}
