import 'package:flutter/material.dart';
import '../constants/app_styles.dart';

class NotificationsScreen extends StatelessWidget {
  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    // Dummy Data
    final List<Map<String, dynamic>> notifications = [
      {
        'id': 1,
        'title': 'Order Completed',
        'message': 'Your order #ORD-123 has been completed. Enjoy your coffee!',
        'time': '2 hours ago',
        'type': 'order',
        'isRead': false,
      },
      {
        'id': 2,
        'title': 'Promo Alert! 50% OFF',
        'message': 'Get 50% discount for all non-coffee items today. limit 1 per user.',
        'time': '5 hours ago',
        'type': 'promo',
        'isRead': true,
      },
      {
        'id': 3,
        'title': 'Order is Ready',
        'message': 'Order #ORD-123 is ready to serve. Please pick it up at the counter.',
        'time': '6 hours ago',
        'type': 'order',
        'isRead': true,
      },
      {
        'id': 4,
        'title': 'Welcome to Manut App!',
        'message': 'Thanks for joining us. Check out our menu and start ordering.',
        'time': '1 day ago',
        'type': 'info',
        'isRead': true,
      },
    ];

    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        title: const Text('Notifications', style: AppTextStyles.h2),
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.black),
          onPressed: () => Navigator.pop(context),
        ),
        actions: [
          TextButton(
            onPressed: () {
              // Mark all as read logic
            },
            child: const Text('Mark all as read', style: TextStyle(color: AppColors.primary)),
          )
        ],
      ),
      body: notifications.isEmpty
          ? Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.notifications_none_outlined, size: 64, color: Colors.grey[300]),
                  const SizedBox(height: 16),
                  Text('No notifications yet', style: TextStyle(color: Colors.grey[500])),
                ],
              ),
            )
          : ListView.separated(
              padding: const EdgeInsets.all(24),
              itemCount: notifications.length,
              separatorBuilder: (context, index) => const SizedBox(height: 16),
              itemBuilder: (context, index) {
                final item = notifications[index];
                return _buildNotificationItem(item);
              },
            ),
    );
  }

  Widget _buildNotificationItem(Map<String, dynamic> item) {
    IconData getIcon() {
      switch (item['type']) {
        case 'order':
          return Icons.shopping_bag_outlined;
        case 'promo':
          return Icons.local_offer_outlined;
        default:
          return Icons.info_outline;
      }
    }

    Color getIconColor() {
      switch (item['type']) {
        case 'order':
          return Colors.orange;
        case 'promo':
          return Colors.blue;
        default:
          return AppColors.primary;
      }
    }

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: item['isRead'] ? Colors.white : AppColors.primary.withOpacity(0.05),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: item['isRead'] ? Colors.transparent : AppColors.primary.withOpacity(0.2),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: getIconColor().withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Icon(getIcon(), color: getIconColor(), size: 24),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      item['title'],
                      style: AppTextStyles.bodyLarge.copyWith(
                        fontWeight: item['isRead'] ? FontWeight.w600 : FontWeight.bold,
                      ),
                    ),
                    Text(
                      item['time'],
                      style: AppTextStyles.caption.copyWith(fontSize: 10),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  item['message'],
                  style: AppTextStyles.bodyMedium.copyWith(
                    color: Colors.grey[600],
                  ),
                ),
              ],
            ),
          ),
          if (!item['isRead']) ...[
            const SizedBox(width: 12),
            Container(
              width: 8,
              height: 8,
              decoration: const BoxDecoration(
                color: AppColors.primary,
                shape: BoxShape.circle,
              ),
            ),
          ]
        ],
      ),
    );
  }
}
