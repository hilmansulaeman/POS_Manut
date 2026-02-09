import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser(request)
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        console.log('🔄 Starting Stock History Migration...')

        // 1. Get Current Stock State (Snapshot Akhir)
        const inventories = await prisma.inventory.findMany();
        // Map<"storeId-productId", quantity>
        const stockMap = new Map<string, number>();
        inventories.forEach(inv => {
            stockMap.set(`${inv.storeId}-${inv.productId}`, inv.quantity);
        });

        // 2. Get Transaction History (Reverse Chronological / Mundur)
        // Kita mundur dari sekarang ke masa lalu untuk merekonstruksi state saldo.
        const transactions = await prisma.transaction.findMany({
            include: { items: true },
            orderBy: { createdAt: 'desc' },
            // Hanya ambil transaksi yang COMPLETED agar akurat (Pending tidak kurangi stok logikanya?)
            // Tapi logic POS kita kurangi stok saat create. 
            // Jadi ambil semua status kecuali mungkin CANCELLED/FAILED jika logicnya stok balik.
            // Asumsi sederhana: Ambil semua karena logikanya create -> potong stok.
        });

        // 3. Cek Log yang sudah ada agar tidak duplikat
        const existingMovements = await prisma.stockMovement.findMany({
            select: { reference: true }
        });
        const processedTxnRefs = new Set(existingMovements.map(m => m.reference).filter(Boolean));

        const newMovements: any[] = [];
        let processedCount = 0;

        for (const txn of transactions) {
            const isAlreadyLogged = processedTxnRefs.has(txn.transactionNo);

            for (const item of txn.items) {
                const key = `${txn.storeId}-${item.productId}`;
                // Get Balance saat ini (Post-Transaction State)
                let currentQty = stockMap.get(key) || 0;

                if (isAlreadyLogged) {
                    // Jika sudah dilog, kita tidak insert baru.
                    // TAPI kita wajib memundurkan state 'stockMap' seolah-olah transaksi ini dibatalkan
                    // agar iterasi berikutnya (transaksi lebih lama) mendapatkan saldo 'BalanceAfter' yang benar.

                    // Transaksi Sale = Mengurangi Stok.
                    // Mundur ke masa lalu = Menambah Stok kembali.
                    stockMap.set(key, currentQty + item.quantity);
                } else {
                    // Belum dilog. Buat Log.
                    // BalanceAfter pada saat itu ADALAH currentQty (karena loop mundur).

                    // Push to array
                    newMovements.push({
                        storeId: txn.storeId,
                        productId: item.productId,
                        type: 'SALE', // Enum value
                        quantity: -item.quantity, // Sale mengurangi stok
                        balanceAfter: currentQty,
                        reference: txn.transactionNo,
                        notes: 'Migrasi Data Historis',
                        createdAt: txn.createdAt,
                        createdBy: txn.cashierId
                    });

                    // Update State Mundur
                    stockMap.set(key, currentQty + item.quantity);
                }
            }
            if (!isAlreadyLogged) processedCount++;
        }

        // 4. Batch Insert
        if (newMovements.length > 0) {
            console.log(`📝 Inserting ${newMovements.length} movement records...`)
            // Prisma createMany is efficient
            await prisma.stockMovement.createMany({
                data: newMovements
            })
        }

        console.log('✅ Migration Compeleted')

        return NextResponse.json({
            success: true,
            message: 'Migrasi berhasil',
            migratedTransactions: processedCount,
            movementsCreated: newMovements.length
        });

    } catch (error: any) {
        console.error('Migration error:', error)
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
    }
}
