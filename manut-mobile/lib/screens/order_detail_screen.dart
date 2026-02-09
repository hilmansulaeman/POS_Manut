import 'package:flutter/material.dart';
import '../constants/app_styles.dart';

class OrderDetailScreen extends StatelessWidget {
  final Map<String, dynamic> order;

  const OrderDetailScreen({super.key, required this.order});

  @override
  Widget build(BuildContext context) {
    // Parse Items
    final List<dynamic> rawItems = order['items_detail'] ?? [];
    double subtotal = 0;

    final List<Map<String, dynamic>> orderItems = rawItems.map((item) {
      final product = item['product'] ?? {};
      final String name = product['name'] ?? 'Unknown Product';
      final int qty = item['quantity'] ?? 0;
      final int price = item['price'] ?? 0;
      final int itemTotal = price * qty;
      
      subtotal += itemTotal;

      // Modifiers? (Backend might return them as json or relation?)
      // For now assume simple structure or empty
      String modifiers = ''; 
      if (item['modifiers'] != null && item['modifiers'] is List) {
         modifiers = (item['modifiers'] as List).map((m) => m['name'] ?? '').join(', ');
      }

      return {
        'qty': qty,
        'name': name,
        'modifiers': modifiers,
        'price': 'Rp ${itemTotal.toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.')}',
      };
    }).toList();

    // Parse Total (remove Rp and . to parse double if needed, but we have strict structure)
    // Actually api_service passes formatted total string.
    // Let's rely on api_service formatting or re-parse if needed. 
    // Ideally we should have passed raw total double from api_service but it formats it.
    // Let's assume order['total'] is the formatted string "Rp 50.000".

    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        title: const Text('Order Details', style: AppTextStyles.h2),
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.black),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 1. Status Card
              _buildStatusCard(),
              
              const SizedBox(height: 24),
              
              // 2. Order Items
              Text('Order Items', style: AppTextStyles.h3),
              const SizedBox(height: 16),
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.grey[100]!),
                ),
                child: ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  itemCount: orderItems.length,
                  separatorBuilder: (context, index) => const Divider(height: 24),
                  itemBuilder: (context, index) {
                    final item = orderItems[index];
                    return Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 24,
                          height: 24,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: AppColors.primary.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            '${item['qty']}x',
                            style: const TextStyle(
                              color: AppColors.primary,
                              fontWeight: FontWeight.bold,
                              fontSize: 12,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(item['name'], style: AppTextStyles.bodyLarge.copyWith(fontWeight: FontWeight.w600)),
                              if (item['modifiers'] != '') ...[
                                const SizedBox(height: 4),
                                Text(
                                  item['modifiers'],
                                  style: AppTextStyles.caption,
                                ),
                              ],
                            ],
                          ),
                        ),
                        Text(item['price'], style: const TextStyle(fontWeight: FontWeight.bold)),
                      ],
                    );
                  },
                ),
              ),
              
              const SizedBox(height: 24),
              
              // 3. Payment Summary
              Text('Payment Summary', style: AppTextStyles.h3),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.grey[100]!),
                ),
                child: Column(
                  children: [
                    _buildSummaryRow(
                      'Subtotal', 
                      'Rp ${subtotal.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.')}'
                    ),
                    const SizedBox(height: 12),
                    // Tax/Discount placehodler logic (since we don't pass them explicitly from List API yet)
                    // If total != subtotal, display diff?
                    // For now keeping it simple as per available data.
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 12),
                      child: Divider(height: 1),
                    ),
                    _buildSummaryRow('Total', order['total'], isTotal: true),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // 4. Order Info
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.grey[100]!),
                ),
                child: Column(
                  children: [
                    _buildInfoRow('Order ID', order['id']),
                    const SizedBox(height: 12),
                    _buildInfoRow('Order Date', _formatDate(order['date'])),
                    const SizedBox(height: 12),
                    _buildInfoRow('Status', order['status']),
                  ],
                ),
              ),
              
              const SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }

  String _formatDate(String isoDate) {
    try {
      final dt = DateTime.parse(isoDate);
      return '${dt.day}/${dt.month}/${dt.year} ${dt.hour}:${dt.minute.toString().padLeft(2, '0')}';
    } catch (e) {
      return isoDate;
    }
  }

  Widget _buildStatusCard() {
    Color statusColor;
    String status = order['status'] ?? 'PENDING';
    String displayStatus = status;
    String description = '';

    // Map Backend Status to UI
    switch (status) {
      case 'PENDING':
        statusColor = Colors.orange;
        displayStatus = 'Waiting Confirmation';
        description = 'Waiting for cashier confirmation.';
        break;
      case 'PAID': // If relevant
        statusColor = Colors.blue;
        displayStatus = 'Paid';
        description = 'Payment received. Preparing order.';
        break;
      case 'PREPARING': // If relevant
        statusColor = Colors.blue;
        displayStatus = 'Preparing'; // "Sedang dimasak/disiapkan"
        description = 'Your order is being prepared.';
        break;
      case 'COMPLETED':
        statusColor = Colors.green;
        displayStatus = 'Completed'; // "Selesai"
        description = 'Order completed.';
        break;
      case 'CANCELLED': // Corrected spelling match backend usually
      case 'CANCELED':
        statusColor = Colors.red;
        displayStatus = 'Canceled';
        description = 'Order was canceled.';
        break;
      default:
        statusColor = Colors.grey;
        description = 'Status: $status';
    }

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: statusColor,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: statusColor.withOpacity(0.3),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Order Status',
            style: TextStyle(color: Colors.white, fontSize: 14),
          ),
          const SizedBox(height: 8),
          Text(
            displayStatus,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 16),
          Text(
            description,
            style: const TextStyle(color: Colors.white, fontSize: 14),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryRow(String label, String value, {bool isTotal = false}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: isTotal 
            ? AppTextStyles.bodyLarge.copyWith(fontWeight: FontWeight.bold)
            : AppTextStyles.bodyMedium.copyWith(color: Colors.grey[600]),
        ),
        Text(
          value,
          style: isTotal 
            ? AppTextStyles.h3.copyWith(color: AppColors.primary, fontSize: 18)
            : AppTextStyles.bodyMedium.copyWith(fontWeight: FontWeight.w600),
        ),
      ],
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: AppTextStyles.bodyMedium.copyWith(color: Colors.grey[600]),
        ),
        Text(
          value,
          style: AppTextStyles.bodyMedium.copyWith(fontWeight: FontWeight.w600),
        ),
      ],
    );
  }
}
