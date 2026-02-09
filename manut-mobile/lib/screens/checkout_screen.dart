import 'package:flutter/material.dart';
import '../constants/app_styles.dart';
import '../services/api_service.dart';

class CheckoutScreen extends StatefulWidget {
  final List<Map<String, dynamic>> items;
  final double totalPrice;

  const CheckoutScreen({
    super.key,
    required this.items,
    required this.totalPrice,
  });

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  String _diningOption = 'Dine In'; // Dine In, Take Away
  String _paymentMethod = 'Cashier'; // Cashier, QRIS
  
  // Table Selection
  List<Map<String, dynamic>> _tables = [];
  int? _selectedTableId;
  
  // Voucher
  final TextEditingController _voucherController = TextEditingController();
  int? _promotionId;
  double _discountAmount = 0;
  bool _isValidatingVoucher = false;

  final ApiService _apiService = ApiService();

  @override
  void initState() {
    super.initState();
    _fetchTables();
  }

  void _fetchTables() async {
    final tables = await _apiService.getTables();
    if (mounted) {
      setState(() {
        _tables = tables;
      });
    }
  }

  void _validateVoucher() async {
    if (_voucherController.text.isEmpty) return;
    setState(() => _isValidatingVoucher = true);

    final result = await _apiService.validateVoucher(_voucherController.text, widget.totalPrice);
    
    if (mounted) {
      setState(() => _isValidatingVoucher = false);
      
      if (result['success'] == true) {
        final promo = result['data'];
        setState(() {
          _promotionId = promo['id'];
          // Use previewDiscount from API or calculate logic locally?
          // Since API returns previewDiscount (we added it), let's use it.
          // Note: In API, it was 'previewDiscount'. 
          _discountAmount = (promo['previewDiscount'] as num).toDouble(); 
        });
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Voucher Applied!'), backgroundColor: Colors.green));
      } else {
        setState(() {
          _promotionId = null;
          _discountAmount = 0;
        });
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(result['message'] ?? 'Invalid Voucher'), backgroundColor: Colors.red));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    double finalTotal = widget.totalPrice - _discountAmount;
    if (finalTotal < 0) finalTotal = 0;

    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        title: const Text('Checkout', style: AppTextStyles.h2),
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.black),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Order Type
            Text('Dining Option', style: AppTextStyles.h3),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: _buildOptionCard(
                    title: 'Dine In',
                    icon: Icons.restaurant,
                    isSelected: _diningOption == 'Dine In',
                    onTap: () => setState(() {
                      _diningOption = 'Dine In';
                      // If tables empty, maybe re-fetch or show error?
                    }),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: _buildOptionCard(
                    title: 'Take Away',
                    icon: Icons.shopping_bag_outlined,
                    isSelected: _diningOption == 'Take Away',
                    onTap: () => setState(() {
                      _diningOption = 'Take Away';
                      _selectedTableId = null; // Clear table if take away
                    }),
                  ),
                ),
              ],
            ),
            
            // Table Selection (Dine In only)
            if (_diningOption == 'Dine In') ...[
              const SizedBox(height: 24),
              Text('Select Table', style: AppTextStyles.h3),
              const SizedBox(height: 12),
              _tables.isEmpty
                  ? const Text('Loading tables...', style: TextStyle(color: Colors.grey))
                  : DropdownButtonFormField<int>(
                      decoration: InputDecoration(
                        filled: true,
                        fillColor: Colors.white,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: BorderSide.none,
                        ),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                      ),
                      hint: const Text('Choose a table'),
                      value: _selectedTableId,
                      items: _tables.map((table) {
                        return DropdownMenuItem<int>(
                          value: table['id'],
                          child: Text('${table['name']} (${table['location'] ?? 'Main Area'})'),
                        );
                      }).toList(),
                      onChanged: (val) => setState(() => _selectedTableId = val),
                    ),
            ],

            const SizedBox(height: 32),

            // 2. Order Summary
            Text('Order Summary', style: AppTextStyles.h3),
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
                  ListView.separated(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: widget.items.length,
                    separatorBuilder: (context, index) => const Divider(height: 24),
                    itemBuilder: (context, index) {
                      final item = widget.items[index];
                      return Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: Colors.grey[100],
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              '${item['qty']}x',
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(item['name'], style: const TextStyle(fontWeight: FontWeight.w600)),
                                if (item['modifiers'] != null && item['modifiers'] != '')
                                  Text(
                                    item['modifiers'],
                                    style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                                  ),
                              ],
                            ),
                          ),
                          Text(
                            'Rp ${(item['price_int'] * item['qty']).toStringAsFixed(0)}',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      );
                    },
                  ),
                  const Divider(height: 24),
                  
                  // Voucher Input
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _voucherController,
                          decoration: InputDecoration(
                            hintText: 'Enter Voucher Code',
                            isDense: true,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(8),
                              borderSide: BorderSide(color: Colors.grey[300]!),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton(
                        onPressed: _isValidatingVoucher ? null : _validateVoucher,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.secondary,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                        ),
                        child: _isValidatingVoucher 
                           ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                           : const Text('Apply', style: TextStyle(color: Colors.white)),
                      ),
                    ],
                  ),
                  
                  const Divider(height: 24),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Subtotal', style: TextStyle(color: Colors.grey)),
                      Text('Rp ${widget.totalPrice.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.bold)),
                    ],
                  ),
                  if (_discountAmount > 0) ...[
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Discount', style: TextStyle(color: Colors.green)),
                        Text('- Rp ${_discountAmount.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.green)),
                      ],
                    ),
                  ],
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Total Payment', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                      Text(
                        'Rp ${finalTotal.toStringAsFixed(0)}',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18, color: AppColors.primary),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),

            // 3. Payment Method
            Text('Payment Method', style: AppTextStyles.h3),
            const SizedBox(height: 16),
            _buildPaymentOption(
              title: 'Pay at Cashier',
              icon: Icons.storefront_outlined,
              value: 'Cashier',
              groupValue: _paymentMethod,
              onChanged: (val) => setState(() => _paymentMethod = val!),
            ),
            const SizedBox(height: 12),
            _buildPaymentOption(
              title: 'QRIS (GoPay, OVO, Dana)',
              icon: Icons.qr_code_scanner,
              value: 'QRIS',
              groupValue: _paymentMethod,
              onChanged: (val) => setState(() => _paymentMethod = val!),
            ),
          ],
        ),
      ),
      bottomNavigationBar: Container(
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.05),
              blurRadius: 10,
              offset: const Offset(0, -5),
            ),
          ],
        ),
          child: ElevatedButton(
          onPressed: _isProcessing ? null : _placeOrder,
          style: ElevatedButton.styleFrom(
            backgroundColor: AppColors.primary,
            padding: const EdgeInsets.symmetric(vertical: 16),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          child: _isProcessing 
            ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
            : const Text(
                'Place Order',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
              ),
        ),
      ),
    );
  }

  bool _isProcessing = false;

  void _placeOrder() async {
    if (_diningOption == 'Dine In' && _selectedTableId == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please select a table'), backgroundColor: Colors.red));
      return;
    }

    setState(() => _isProcessing = true);
    
    final userData = await _apiService.getUserData(); 
    
    final name = userData['name'];
    final phone = userData['phone'];

    if (phone == null || phone.isEmpty) {
       setState(() => _isProcessing = false);
       ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Error: User phone number not found. Please update profile.')));
       return; 
    }

    // Calculate final
    double finalTotal = widget.totalPrice - _discountAmount;
    if (finalTotal < 0) finalTotal = 0;

    final result = await _apiService.createOrder(
      name: name ?? 'Customer',
      phone: phone, 
      storeId: 1, 
      items: widget.items, 
      totalAmount: finalTotal, 
      orderType: _diningOption,
      tableId: _diningOption == 'Dine In' ? _selectedTableId : null,
      promotionId: _promotionId,
      discount: _discountAmount
    );

    setState(() => _isProcessing = false);

    if (result['success'] == true) {
        _showSuccessDialog();
    } else {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(result['message'] ?? 'Failed to place order'),
          backgroundColor: Colors.red,
        ));
    }
  }

  void _showSuccessDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: Padding(
          padding: const EdgeInsets.all(32.0),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.green[50],
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.check, size: 40, color: Colors.green),
              ),
              const SizedBox(height: 24),
              const Text(
                'Order Placed!',
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              Text(
                'Order #${DateTime.now().millisecond} created.', // Usually returned from API
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.grey),
              ),
              const SizedBox(height: 12),
              Text(
                _paymentMethod == 'Cashier' 
                    ? 'Please proceed to the cashier to pay.' 
                    : 'Please complete the payment via QRIS.',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.grey),
              ),
              const SizedBox(height: 32),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    Navigator.of(context).pop(); // Close dialog
                    Navigator.of(context).pop(); // Close Checkout
                    Navigator.of(context).pop(); // Close Cart
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primary,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                  child: const Text('OK', style: TextStyle(color: Colors.white)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildOptionCard({
    required String title,
    required IconData icon,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primary : Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isSelected ? AppColors.primary : Colors.grey[200]!,
          ),
          boxShadow: [
            if (!isSelected)
              BoxShadow(
                color: Colors.grey.withOpacity(0.05),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
          ],
        ),
        child: Column(
          children: [
            Icon(
              icon,
              color: isSelected ? Colors.white : Colors.grey[600],
              size: 28,
            ),
            const SizedBox(height: 8),
            Text(
              title,
              style: TextStyle(
                color: isSelected ? Colors.white : Colors.black,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentOption({
    required String title,
    required IconData icon,
    required String value,
    required String groupValue,
    required void Function(String?) onChanged,
  }) {
    bool isSelected = value == groupValue;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isSelected ? AppColors.primary : Colors.grey[200]!,
        ),
      ),
      child: RadioListTile<String>(
        value: value,
        groupValue: groupValue,
        onChanged: onChanged,
        activeColor: AppColors.primary,
        secondary: Icon(icon, color: isSelected ? AppColors.primary : Colors.grey[600]),
        title: Text(
          title, 
          style: TextStyle(
            fontWeight: isSelected ? FontWeight.bold : FontWeight.normal
          ),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      ),
    );
  }
}
