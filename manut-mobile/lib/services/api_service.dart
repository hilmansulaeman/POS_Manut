import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  // Use http://localhost:3000/api for Chrome/iOS Simulator
  // Use http://10.0.2.2:3000/api for Android Emulator
  // NOTE: If running on Web (Chrome), ensure the Backend handles CORS!
  static const String baseUrl = 'http://localhost:3000/api';

  // --- Auth ---

  Future<Map<String, dynamic>> login(String email) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/login-customer'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email}),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 200 && data['success'] == true) {
        // Save token and user data
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('token', data['token']);
        await prefs.setString('user_email', data['customer']['email'] ?? '');
        await prefs.setString('user_phone', data['customer']['phone']);
        await prefs.setString('user_name', data['customer']['name']);
        
        return {'success': true, 'data': data['customer']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Login failed'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'};
    }
  }

  Future<Map<String, dynamic>> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/customer/register'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'name': name,
          'email': email,
          'phone': phone,
          'password': password,
        }),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 201 && data['success'] == true) {
        // Save token and user data (Optional: if you want auto-login after register)
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('token', data['data']['token']);
        await prefs.setString('user_email', data['data']['customer']['email'] ?? '');
        await prefs.setString('user_phone', data['data']['customer']['phone']);
        await prefs.setString('user_name', data['data']['customer']['name']);

        return {'success': true, 'data': data['data']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Registration failed'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'};
    }
  }

  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }

  Future<Map<String, dynamic>> updateProfile({
    required String currentPhone,
    required String name,
    required String email,
    required String phone, // New phone if changed
  }) async {
    try {
      final body = {
        'phone': currentPhone,
        'name': name,
        'email': email,
        'newPhone': phone != currentPhone ? phone : null,
      };

      final response = await http.post(
        Uri.parse('$baseUrl/customer/profile'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(body),
      );

      final data = json.decode(response.body);
      
      if (response.statusCode == 200 && data['success'] == true) {
        // Update Local Session
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('user_name', name);
        await prefs.setString('user_email', email);
        if (phone != currentPhone) {
           await prefs.setString('user_phone', phone);
        }

        return {'success': true, 'data': data['data']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Update failed'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'}; 
    }
  }

  Future<Map<String, dynamic>> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    try {
      final userData = await getUserData();
      final phone = userData['phone'];
      
      if (phone == null || phone.isEmpty) {
        return {'success': false, 'message': 'Not logged in'};
      }

      final body = {
        'phone': phone,
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      };

      final response = await http.post(
        Uri.parse('$baseUrl/customer/profile/password'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(body),
      );

      final data = json.decode(response.body);
      
      if (response.statusCode == 200 && data['success'] == true) {
        return {'success': true, 'message': data['message']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Failed to change password'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'}; 
    }
  }

  Future<Map<String, dynamic>> forgotPassword(String email) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/customer/profile/forgot-password'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email}),
      );

      final data = json.decode(response.body);
      
      if (response.statusCode == 200 && data['success'] == true) {
        return {'success': true, 'message': data['message']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Request failed'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'}; 
    }
  }

  Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.containsKey('token');
  }

  Future<Map<String, String>> getUserData() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'name': prefs.getString('user_name') ?? 'Guest',
      'email': prefs.getString('user_email') ?? '',
      'phone': prefs.getString('user_phone') ?? '',
    };
  }

  // --- Products & Categories ---

  // Fetch Categories
  Future<List<Map<String, dynamic>>> getCategories() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/customer/categories'));

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        if (data['success'] == true) {
          final List<dynamic> cats = data['data'];
          
          List<Map<String, dynamic>> mappedCats = cats.map((c) {
            // Assign icon based on name (simple heuristic)
            IconData icon = Icons.grid_view;
            String nameLower = c['name'].toString().toLowerCase();
            
            if (nameLower.contains('coffee')) icon = Icons.coffee;
            else if (nameLower.contains('snack')) icon = Icons.cookie;
            else if (nameLower.contains('food') || nameLower.contains('rice')) icon = Icons.restaurant;
            else if (nameLower.contains('drink') || nameLower.contains('tea')) icon = Icons.local_drink;

            return {
              'id': c['id'],
              'name': c['name'],
              'slug': c['slug'],
              'icon': icon, 
            };
          }).toList().cast<Map<String, dynamic>>();

          // Prepend 'All' category
          mappedCats.insert(0, {'name': 'All', 'icon': Icons.grid_view, 'id': 0});
          
          return mappedCats;
        }
      }
      return [];
    } catch (e) {
      print('Error fetching categories: $e');
      return [];
    }
  }

  // Fetch Products
  Future<List<Map<String, dynamic>>> getProducts({String? categoryId}) async {
    try {
      String url = '$baseUrl/customer/menu';
      if (categoryId != null && categoryId != 'All') {
        // Assuming we might pass ID, but for now filtering by ID logic might be needed
        // The UI currently filters by Name locally or passes ID. 
        // Let's support passing categoryId if available.
        url += '?categoryId=$categoryId';
      }

      final response = await http.get(Uri.parse(url));

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        if (data['success'] == true) {
          final List<dynamic> products = data['data'];
          
          // Map to match the app's internal structure
          return products.map((p) {
            return {
              'id': p['id'],
              'name': p['name'],
              'price_int': p['price'],
              'price': 'Rp ${p['price'].toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.')}',
              'rating': '4.5', // Default for now
              'category': p['category'] != null ? p['category']['name'] : 'Other',
              'categoryId': p['category'] != null ? p['category']['id'] : 0,
              'image': p['imageUrl'] != null && p['imageUrl'].isNotEmpty 
                  ? p['imageUrl'] 
                  : 'assets/images/logo.png',
              'description': p['description'] ?? '',
              'modifierGroups': p['modifierGroups'] ?? [],
            };
          }).toList();
        }
      }
      return [];
    } catch (e) {
      print('Error fetching products: $e');
      return [];
    }
  }

  // --- Orders ---

  Future<List<Map<String, dynamic>>> getTables() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/customer/tables?storeId=1'));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return List<Map<String, dynamic>>.from(data['data']);
        }
      }
      return [];
    } catch (e) {
      print('Error fetching tables: $e');
      return [];
    }
  }

  Future<Map<String, dynamic>> validateVoucher(String code, double subtotal) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/customer/promotions/validate'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'code': code,
          'subtotal': subtotal,
          'storeId': 1 // Default
        }),
      );

      final data = json.decode(response.body);
      if (response.statusCode == 200 && data['success'] == true) {
        return {'success': true, 'data': data['data']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Voucher invalid'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'};
    }
  }

  // --- Orders ---

  Future<Map<String, dynamic>> createOrder({
    required String name,
    required String phone,
    required int storeId,
    required List<Map<String, dynamic>> items,
    required double totalAmount,
    required String orderType, // DINE_IN or TAKEAWAY
    int? tableId,
    int? promotionId,
    double? discount,
  }) async {
    try {
      // Prepare Items
      final orderItems = items.map((item) {
        return {
          'productId': item['id'],
          'quantity': item['qty'],
          'price': item['price_int'],
          'modifiers': [], // Simplified for now
        };
      }).toList();

      final body = {
        'customerName': name,
        'customerPhone': phone,
        'storeId': storeId,
        'items': orderItems,
        'totalAmount': totalAmount,
        'orderType': orderType == 'Dine In' ? 'DINE_IN' : 'TAKEAWAY',
        'tableId': tableId,
        'promotionId': promotionId,
        'discount': discount ?? 0,
      };

      final response = await http.post(
        Uri.parse('$baseUrl/customer/orders'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(body),
      );

      final data = json.decode(response.body);
      
      if (response.statusCode == 201 && data['success'] == true) {
        return {'success': true, 'data': data['data']};
      } else {
         return {'success': false, 'message': data['error'] ?? 'Failed to place order'};
      }

    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'};
    }
  }
  // --- Addresses ---

  Future<List<Map<String, dynamic>>> getAddresses() async {
    try {
      final userData = await getUserData();
      final phone = userData['phone'];
      
      if (phone == null || phone.isEmpty) return [];

      final response = await http.get(
        Uri.parse('$baseUrl/customer/addresses?phone=$phone'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          return List<Map<String, dynamic>>.from(data['data']);
        }
      }
      return [];
    } catch (e) {
      print('Error fetching addresses: $e');
      return [];
    }
  }

  Future<Map<String, dynamic>> addAddress({
    required String label,
    required String fullAddress,
    required String receiverName,
    required String phoneNumber,
    String? note,
    bool isPrimary = false,
  }) async {
    try {
      final userData = await getUserData();
      final customerPhone = userData['phone'];

      if (customerPhone == null || customerPhone.isEmpty) {
        return {'success': false, 'message': 'User not logged in'};
      }

      final body = {
        'customerPhone': customerPhone,
        'label': label,
        'fullAddress': fullAddress,
        'receiverName': receiverName,
        'phoneNumber': phoneNumber,
        'note': note,
        'isPrimary': isPrimary,
      };

      final response = await http.post(
        Uri.parse('$baseUrl/customer/addresses'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode(body),
      );

      final data = json.decode(response.body);

      if (response.statusCode == 201 && data['success'] == true) {
        return {'success': true, 'data': data['data']};
      } else {
        return {'success': false, 'message': data['error'] ?? 'Failed to add address'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Connection error: $e'};
    }
  }
  Future<List<Map<String, dynamic>>> getOrders() async {
    try {
      final userData = await getUserData();
      final phone = userData['phone'];

      if (phone == null || phone.isEmpty) return [];

      final response = await http.get(
        Uri.parse('$baseUrl/customer/orders?phone=$phone'),
        headers: {'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data['success'] == true) {
          final List<dynamic> orders = data['data'];
          
          return orders.map((o) {
            String dateStr = o['createdAt'];
            int itemCount = (o['items'] as List).fold(0, (sum, i) => sum + (i['quantity'] as int));
            
            return {
              'id': o['transactionNo'],
              'raw_id': o['id'],
              'date': dateStr,
              'status': o['status'],
              'items': itemCount,
              'items_detail': o['items'],
              'total': 'Rp ${o['total'].toString().replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.')}',
              'image': 'assets/images/logo.png', // Placeholder
            };
          }).toList().cast<Map<String, dynamic>>();
        }
      }
      return [];
    } catch (e) {
      print('Error fetching orders: $e');
      return [];
    }
  }
}
