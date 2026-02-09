import 'package:flutter/material.dart';

// Dummy Categories
final List<Map<String, dynamic>> categories = [
  {'name': 'All', 'icon': Icons.grid_view},
  {'name': 'Coffee', 'icon': Icons.coffee},
  {'name': 'Non-Coffee', 'icon': Icons.local_drink},
  {'name': 'Snack', 'icon': Icons.cookie},
  {'name': 'Food', 'icon': Icons.restaurant},
];

// Dummy Products
final List<Map<String, dynamic>> allProducts = [
  {
    'id': 1,
    'name': 'Kopi Susu Manut',
    'price_int': 18000,
    'price': 'Rp 18.000',
    'rating': '4.8',
    'category': 'Coffee',
    'image': 'assets/images/logo.png',
  },
  {
    'id': 2,
    'name': 'Americano',
    'price_int': 15000,
    'price': 'Rp 15.000',
    'rating': '4.5',
    'category': 'Coffee',
    'image': 'assets/images/logo.png',
  },
  {
    'id': 3,
    'name': 'Croissant',
    'price_int': 22000,
    'price': 'Rp 22.000',
    'rating': '4.7',
    'category': 'Snack',
    'image': 'assets/images/logo.png',
  },
  {
    'id': 4,
    'name': 'Latte Art',
    'price_int': 25000,
    'price': 'Rp 25.000',
    'rating': '4.9',
    'category': 'Coffee',
    'image': 'assets/images/logo.png',
  },
  {
    'id': 5,
    'name': 'Matcha Latte',
    'price_int': 24000,
    'price': 'Rp 24.000',
    'rating': '4.6',
    'category': 'Non-Coffee',
    'image': 'assets/images/logo.png',
  },
  {
    'id': 6,
    'name': 'Nasi Goreng',
    'price_int': 30000,
    'price': 'Rp 30.000',
    'rating': '4.5',
    'category': 'Food',
    'image': 'assets/images/logo.png',
  },
];
