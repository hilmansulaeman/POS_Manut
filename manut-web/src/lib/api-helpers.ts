// API Response types
export interface ApiResponse<T = any> {
    success: boolean
    data?: T
    error?: string
    message?: string
}

export interface PaginationParams {
    page?: number
    limit?: number
    search?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
}

export interface PaginatedResponse<T> {
    data: T[]
    pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
    }
}

// Helper to create paginated response
export function createPaginatedResponse<T>(
    data: T[],
    total: number,
    page: number,
    limit: number
): PaginatedResponse<T> {
    return {
        data,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    }
}

// Helper to parse pagination params
export function parsePaginationParams(searchParams: URLSearchParams): {
    skip: number
    take: number
    page: number
    limit: number
} {
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10')))
    const skip = (page - 1) * limit

    return { skip, take: limit, page, limit }
}

// Error response helper
export function errorResponse(message: string, status: number = 400) {
    return Response.json({ success: false, error: message }, { status })
}

// Success response helper
export function successResponse<T>(data: T, message?: string, status: number = 200) {
    return Response.json({ success: true, data, message }, { status })
}
