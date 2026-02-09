export const apiDocumentation = {
    openapi: '3.0.0',
    info: {
        title: 'POS Manut API - Complete',
        version: '2.0.0',
        description: 'Comprehensive REST API documentation for POS Manut Point of Sale System with 45+ endpoints',
        contact: {
            name: 'API Support',
            email: 'support@manut.com',
        },
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Development server',
        },
        {
            url: 'https://api.manut.com',
            description: 'Production server',
        },
    ],
    tags: [
        { name: 'Authentication', description: 'User and customer authentication' },
        { name: 'Products', description: 'Product catalog management' },
        { name: 'Categories', description: 'Category management' },
        { name: 'Transactions', description: 'Transaction processing and payment' },
        { name: 'Inventory', description: 'Stock and inventory management' },
        { name: 'Customers', description: 'Customer relationship management' },
        { name: 'Shifts', description: 'Cashier shift management' },
        { name: 'Reports', description: 'Analytics and reporting' },
        { name: 'Settings', description: 'System settings and configuration' },
        { name: 'Users', description: 'Staff and user management' },
    ],
    paths: {
        '/api/auth/login': {
            post: {
                tags: ['Authentication'],
                summary: 'Staff/Admin login',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string', format: 'email', example: 'admin@manut.com' },
                                    password: { type: 'string', format: 'password', example: 'admin123' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Login successful' },
                    401: { description: 'Invalid credentials' },
                },
            },
        },
        '/api/auth/register-customer': {
            post: {
                tags: ['Authentication'],
                summary: 'Customer registration (Mobile App)',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['phone', 'name', 'password'],
                                properties: {
                                    phone: { type: 'string', example: '081234567890' },
                                    email: { type: 'string', format: 'email' },
                                    name: { type: 'string', example: 'John Doe' },
                                    password: { type: 'string', minLength: 6 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: 'Customer registered with auto-login token' },
                },
            },
        },
        '/api/auth/login-customer': {
            post: {
                tags: ['Authentication'],
                summary: 'Customer login (Mobile App)',
                responses: {
                    200: { description: 'Login successful' },
                },
            },
        },
        '/api/products': {
            get: {
                tags: ['Products'],
                summary: 'List products',
                parameters: [
                    { name: 'page', in: 'query', schema: { type: 'integer' } },
                    { name: 'search', in: 'query', schema: { type: 'string' } },
                ],
                responses: {
                    200: { description: 'Products retrieved' },
                },
            },
            post: {
                tags: ['Products'],
                summary: 'Create product',
                security: [{ cookieAuth: [] }],
                responses: {
                    201: { description: 'Product created' },
                },
            },
        },
        '/api/products/{id}': {
            get: {
                tags: ['Products'],
                summary: 'Get product detail',
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Product details' },
                },
            },
            put: {
                tags: ['Products'],
                summary: 'Update product',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Product updated' },
                },
            },
            delete: {
                tags: ['Products'],
                summary: 'Delete product',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Product deleted' },
                },
            },
        },
        '/api/categories': {
            get: {
                tags: ['Categories'],
                summary: 'List categories',
                responses: {
                    200: { description: 'Categories retrieved' },
                },
            },
        },
        '/api/categories/{id}': {
            get: {
                tags: ['Categories'],
                summary: 'Get category detail',
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Category details with products' },
                },
            },
            put: {
                tags: ['Categories'],
                summary: 'Update category',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Category updated' },
                },
            },
            delete: {
                tags: ['Categories'],
                summary: 'Delete category',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Category deleted' },
                },
            },
        },
        '/api/transactions': {
            get: {
                tags: ['Transactions'],
                summary: 'List transactions',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Transactions retrieved' },
                },
            },
            post: {
                tags: ['Transactions'],
                summary: 'Create transaction',
                description: 'Create transaction with automatic inventory deduction',
                security: [{ cookieAuth: [] }],
                responses: {
                    201: { description: 'Transaction created' },
                },
            },
        },
        '/api/transactions/{id}': {
            get: {
                tags: ['Transactions'],
                summary: 'Get transaction detail (Receipt)',
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Full transaction details for receipt generation' },
                },
            },
        },
        '/api/transactions/{id}/pay': {
            post: {
                tags: ['Transactions'],
                summary: 'Process payment (Dummy)',
                description: 'Mark transaction as paid and deduct inventory',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Payment processed, inventory deducted' },
                },
            },
        },
        '/api/transactions/{id}/void': {
            post: {
                tags: ['Transactions'],
                summary: 'Cancel transaction',
                description: 'Cancel transaction and restore inventory',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                requestBody: {
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    reason: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Transaction cancelled, stock restored' },
                },
            },
        },
        '/api/payment-methods': {
            get: {
                tags: ['Transactions'],
                summary: 'List payment methods',
                responses: {
                    200: { description: 'Available payment methods (Cash, Card, E-Wallet, QRIS)' },
                },
            },
        },
        '/api/inventory': {
            get: {
                tags: ['Inventory'],
                summary: 'List inventory',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Inventory list' },
                },
            },
        },
        '/api/inventory/adjustment': {
            patch: {
                tags: ['Inventory'],
                summary: 'Adjust stock manually',
                description: 'Add or reduce stock with audit logging',
                security: [{ cookieAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['productId', 'storeId', 'quantity', 'type'],
                                properties: {
                                    productId: { type: 'integer' },
                                    storeId: { type: 'integer' },
                                    quantity: { type: 'integer', description: 'Positive to add, negative to subtract' },
                                    type: { type: 'string', enum: ['PURCHASE', 'DAMAGE', 'LOSS', 'RETURN', 'ADJUSTMENT'] },
                                    notes: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Stock adjusted successfully' },
                },
            },
        },
        '/api/inventory/logs': {
            get: {
                tags: ['Inventory'],
                summary: 'Inventory audit trail',
                description: 'View all stock movements and changes',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Inventory movement history' },
                },
            },
        },
        '/api/inventory/low-stock': {
            get: {
                tags: ['Inventory'],
                summary: 'Low stock alerts',
                description: 'Products below minimum stock level with severity classification',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Low stock items with alert levels' },
                },
            },
        },
        '/api/customers': {
            get: {
                tags: ['Customers'],
                summary: 'List customers',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Customer list' },
                },
            },
            post: {
                tags: ['Customers'],
                summary: 'Create customer',
                security: [{ cookieAuth: [] }],
                responses: {
                    201: { description: 'Customer created' },
                },
            },
        },
        '/api/customers/{id}': {
            put: {
                tags: ['Customers'],
                summary: 'Update customer profile',
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Customer updated' },
                },
            },
        },
        '/api/customers/{id}/history': {
            get: {
                tags: ['Customers'],
                summary: 'Customer purchase history',
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Transaction history with total spent' },
                },
            },
        },
        '/api/customers/{id}/points': {
            get: {
                tags: ['Customers'],
                summary: 'Loyalty points balance',
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
                ],
                responses: {
                    200: { description: 'Current loyalty points' },
                },
            },
        },
        '/api/shifts/status': {
            get: {
                tags: ['Shifts'],
                summary: 'Check shift status',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Current shift status (OPEN/CLOSED)' },
                },
            },
        },
        '/api/shifts/open': {
            post: {
                tags: ['Shifts'],
                summary: 'Open shift',
                security: [{ cookieAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['initialCash'],
                                properties: {
                                    initialCash: { type: 'number', example: 500000 },
                                    notes: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Shift opened successfully' },
                },
            },
        },
        '/api/shifts/close': {
            post: {
                tags: ['Shifts'],
                summary: 'Close shift',
                description: 'Close shift with cash count and over/short calculation',
                security: [{ cookieAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['finalCash'],
                                properties: {
                                    finalCash: { type: 'number', example: 2500000 },
                                    notes: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Shift closed with cash reconciliation' },
                },
            },
        },
        '/api/shifts/summary': {
            get: {
                tags: ['Shifts'],
                summary: 'Current shift summary',
                description: 'Real-time statistics for active shift',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Shift performance metrics' },
                },
            },
        },
        '/api/reports/sales-summary': {
            get: {
                tags: ['Reports'],
                summary: 'Sales analytics',
                description: 'Daily/monthly sales charts and trends',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'period', in: 'query', schema: { type: 'string', enum: ['daily', 'weekly', 'monthly'] } },
                    { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
                    { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
                ],
                responses: {
                    200: { description: 'Sales chart data and summary' },
                },
            },
        },
        '/api/reports/top-products': {
            get: {
                tags: ['Reports'],
                summary: 'Best selling products',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
                ],
                responses: {
                    200: { description: 'Top products by quantity sold' },
                },
            },
        },
        '/api/reports/payment-distribution': {
            get: {
                tags: ['Reports'],
                summary: 'Payment method distribution',
                description: 'Percentage breakdown by payment type',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Payment method statistics' },
                },
            },
        },
        '/api/reports/profit-loss': {
            get: {
                tags: ['Reports'],
                summary: 'Profit & Loss report',
                description: 'Revenue, costs, and profit margins',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'P&L statement with estimated COGS' },
                },
            },
        },
        '/api/settings/store': {
            get: {
                tags: ['Settings'],
                summary: 'Get store settings',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Store information (name, address, phone)' },
                },
            },
            put: {
                tags: ['Settings'],
                summary: 'Update store settings',
                security: [{ cookieAuth: [] }],
                responses: {
                    200: { description: 'Store settings updated' },
                },
            },
        },
        '/api/users': {
            get: {
                tags: ['Users'],
                summary: 'List staff accounts',
                security: [{ cookieAuth: [] }],
                parameters: [
                    { name: 'role', in: 'query', schema: { type: 'string' } },
                ],
                responses: {
                    200: { description: 'Staff list with roles' },
                },
            },
        },
    },
    components: {
        securitySchemes: {
            cookieAuth: {
                type: 'apiKey',
                in: 'cookie',
                name: 'token',
            },
        },
    },
}
