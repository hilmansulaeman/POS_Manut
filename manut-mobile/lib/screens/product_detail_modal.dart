import 'package:flutter/material.dart';
import '../constants/app_styles.dart';

class ProductDetailModal extends StatefulWidget {
  final Map<String, dynamic> product;
  final Function(Map<String, dynamic>) onAddToCart;

  const ProductDetailModal({super.key, required this.product, required this.onAddToCart});

  @override
  State<ProductDetailModal> createState() => _ProductDetailModalState();
}

class _ProductDetailModalState extends State<ProductDetailModal> {
  // Dummy modifiers based on product category
  String _sugarLevel = 'Normal Sugar';
  String _milkType = 'Fresh Milk';
  int _qty = 1;

  final List<String> _sugarOptions = ['Normal Sugar', 'Less Sugar', 'No Sugar'];
  final List<Map<String, dynamic>> _milkOptions = [
    {'name': 'Fresh Milk', 'price': 0},
    {'name': 'Oat Milk', 'price': 5000},
    {'name': 'Soy Milk', 'price': 5000},
  ];

  int get _totalPrice {
    int basePrice = widget.product['price_int'];
    int milkPrice = _milkOptions.firstWhere((m) => m['name'] == _milkType)['price'];
    return (basePrice + milkPrice) * _qty;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 1. Header (Image + Close Button)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 80,
                height: 80,
                decoration: BoxDecoration(
                  color: Colors.grey[100],
                  borderRadius: BorderRadius.circular(12),
                  image: const DecorationImage(
                    image: AssetImage('assets/images/logo.png'), // Placeholder
                    fit: BoxFit.contain,
                  ),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(widget.product['name'], style: AppTextStyles.h3),
                    const SizedBox(height: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppColors.secondary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        widget.product['category'],
                        style: const TextStyle(
                          color: AppColors.secondary,
                          fontSize: 12, 
                          fontWeight: FontWeight.w600
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      widget.product['price'],
                      style: AppTextStyles.h3.copyWith(color: AppColors.primary),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.close),
              )
            ],
          ),
          
          const Divider(height: 32),

          // 2. Modifiers (Only for Coffee/Non-Coffee)
          if (['Coffee', 'Non-Coffee'].contains(widget.product['category'])) ...[
            Text('Sugar Level', style: AppTextStyles.bodyLarge.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: _sugarOptions.map((option) {
                bool isSelected = _sugarLevel == option;
                return GestureDetector(
                  onTap: () {
                    setState(() => _sugarLevel = option);
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                    decoration: BoxDecoration(
                      color: isSelected ? AppColors.primary : Colors.transparent,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: isSelected ? AppColors.primary : Colors.grey[300]!,
                        width: 1,
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (isSelected) ...[
                          const Icon(Icons.check, color: Colors.white, size: 16),
                          const SizedBox(width: 6),
                        ],
                        Text(
                          option,
                          style: TextStyle(
                            color: isSelected ? Colors.white : Colors.black,
                            fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                            fontSize: 14,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
            
            const SizedBox(height: 24),

            Text('Milk Preference', style: AppTextStyles.bodyLarge.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Column(
              children: _milkOptions.map((option) {
                bool isSelected = _milkType == option['name'];
                return RadioListTile<String>(
                  title: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(option['name']),
                      if (option['price'] > 0)
                        Text('+Rp ${option['price']}', style: const TextStyle(color: Colors.grey, fontSize: 12)),
                    ],
                  ),
                  value: option['name'],
                  groupValue: _milkType,
                  activeColor: AppColors.primary,
                  onChanged: (value) {
                    setState(() => _milkType = value!);
                  },
                  contentPadding: EdgeInsets.zero,
                  dense: true,
                );
              }).toList(),
            ),
            const Divider(height: 32),
          ],

          // 3. Qty & Add Button
          Row(
            children: [
              // Qty Control
              Container(
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey[300]!),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    IconButton(
                      icon: const Icon(Icons.remove),
                      onPressed: () {
                        if (_qty > 1) setState(() => _qty--);
                      },
                    ),
                    Text('$_qty', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                    IconButton(
                      icon: const Icon(Icons.add, color: AppColors.primary),
                      onPressed: () {
                        setState(() => _qty++);
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              
              // Add Button
              Expanded(
                child: SizedBox(
                  height: 50,
                  child: ElevatedButton(
                    onPressed: () {
                      final itemToAdd = {
                        ...widget.product,
                        'qty': _qty,
                        'modifiers': ['Coffee', 'Non-Coffee'].contains(widget.product['category']) 
                            ? '$_sugarLevel, $_milkType' 
                            : '',
                        'price_int': _totalPrice ~/ _qty, // Simpan harga per item + modifier
                      };
                      widget.onAddToCart(itemToAdd);
                      Navigator.pop(context);
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: Text(
                      'Add - Rp ${_totalPrice.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.')}',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
        ],
      ),
    );
  }
}
