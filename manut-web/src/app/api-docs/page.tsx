'use client'

import SwaggerUI from 'swagger-ui-react'
import 'swagger-ui-react/swagger-ui.css'
import { apiDocumentation } from '@/lib/swagger'

export default function ApiDocsPage() {
    return (
        <div className="min-h-screen bg-white">
            <div className="container mx-auto py-8">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">API Documentation</h1>
                    <p className="text-gray-600 mt-2">
                        Interactive API documentation for POS Manut RESTful API
                    </p>
                </div>
                <SwaggerUI spec={apiDocumentation} />
            </div>
        </div>
    )
}
