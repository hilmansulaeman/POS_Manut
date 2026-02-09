'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import apiClient from '@/lib/api-client'
import Image from 'next/image'

const LoginPage = () => {
    const router = useRouter()
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [showSplash, setShowSplash] = useState(true)

    useEffect(() => {
        const timer = setTimeout(() => {
            setShowSplash(false)
        }, 2000)

        return () => clearTimeout(timer)
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        try {
            const response = await apiClient.post('/auth/login', formData)

            // Java Backend returns JwtResponse directly on 200 OK
            if (response.status === 200) {
                const user = response.data
                // Redirect based on role
                const role = user.role

                // Store token in localStorage if needed (Backup for Cookies)
                localStorage.setItem('token', user.token)
                localStorage.setItem('user', JSON.stringify(user))

                if (['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(role)) {
                    router.push('/dashboard')
                } else if (role === 'CASHIER') {
                    router.push('/pos')
                } else {
                    router.push('/dashboard')
                }
            }
        } catch (err: any) {
            console.error('Login error', err)
            setError(err.response?.data?.message || err.response?.data || 'Login gagal')
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            {/* Splash Screen */}
            <div
                className={`fixed inset-0 z-50 flex items-center justify-center bg-[#313131] transition-opacity duration-700 ease-in-out ${showSplash ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
            >
                {/* Background Pattern */}
                <div className="absolute inset-0 z-0 opacity-20">
                    <Image
                        src="/bg_login.svg"
                        alt="Background Pattern"
                        fill
                        className="object-cover"
                        priority
                    />
                </div>

                {/* Logo */}
                <div className="relative z-10 w-[300px] h-[100px] animate-pulse">
                    <Image
                        src="/logo_login.png"
                        alt="POS Manut"
                        fill
                        className="object-contain"
                        priority
                    />
                </div>
            </div>

            <div className="min-h-screen flex items-center justify-center p-4 relative bg-[#313131] overflow-hidden">
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                    <Image
                        src="/bg_login.svg"
                        alt="Background"
                        fill
                        className="object-cover"
                        priority
                    />
                </div>

                <div className="w-full max-w-md z-10 relative">
                    {/* Logo/Brand */}
                    <div className="text-center mb-8">
                        <div className="flex justify-center mb-4">
                            <div className="relative w-[300px] h-[80px]">
                                <Image
                                    src="/logo_login.png"
                                    alt="POS Manut"
                                    fill
                                    className="object-contain"
                                    priority
                                />
                            </div>
                        </div>
                    </div>

                    {/* Login Card */}
                    <div className="bg-white rounded-2xl shadow-xl p-8">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Error Message */}
                            {error && (
                                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                                    {error}
                                </div>
                            )}

                            {/* Email Input */}
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                    Email
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition text-gray-900 placeholder-gray-400 force-visible-input"
                                    placeholder="nama@example.com"
                                />
                            </div>

                            {/* Password Input */}
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                                    Password
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    required
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition text-gray-900 placeholder-gray-400 force-visible-input"
                                    placeholder="••••••••"
                                />
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-[#535353] hover:bg-[#535353] text-white font-semibold py-3 px-4 rounded-lg transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Memproses...' : 'Masuk'}
                            </button>
                        </form>

                        {/* Demo Credentials */}


                        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                            <p className="text-xs text-gray-600 text-center mb-2">Demo Credentials:</p>
                            <p className="text-xs text-gray-500 text-center">
                                Admin: admin@manut.com / admin123<br />
                                Kasir: cashier@manut.com / cashier123
                            </p>
                        </div>
                    </div>

                    {/* Footer */}
                    <p className="text-center text-sm text-gray-600 mt-6">
                        © 2024 POS Manut. All rights reserved.
                    </p>
                </div>
            </div>
        </>
    )
}

export default LoginPage;
