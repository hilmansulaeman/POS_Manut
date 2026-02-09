import 'package:flutter/material.dart';
import '../constants/app_styles.dart';

class HelpSupportScreen extends StatelessWidget {
  const HelpSupportScreen({super.key});

  @override
  Widget build(BuildContext context) {
    // FAQ Data
    final List<Map<String, String>> faqs = [
      {
        'question': 'How do I place an order?',
        'answer': 'Go to the Menu tab, select your items, add them to cart, and proceed to checkout.',
      },
      {
        'question': 'Can I cancel my order?',
        'answer': 'You can cancel your order if it is still in "Pending" status. Once "Preparing", it cannot be canceled.',
      },
      {
        'question': 'How do I change my address?',
        'answer': 'Go to Profile > Saved Addresses to add or edit your delivery addresses.',
      },
      {
        'question': 'What payment methods are accepted?',
        'answer': 'We accept Cash at the counter and QRIS (GoPay, OVO, Dana, etc.).',
      },
    ];

    return Scaffold(
      backgroundColor: Colors.grey[50],
      appBar: AppBar(
        title: const Text('Help & Support', style: AppTextStyles.h2),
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
              Text('Frequently Asked Questions', style: AppTextStyles.h3),
              const SizedBox(height: 16),
              ...faqs.map((faq) => _buildFaqItem(faq)).toList(),
              
              const SizedBox(height: 32),
              
              Text('Contact Us', style: AppTextStyles.h3),
              const SizedBox(height: 16),
              _buildContactItem(Icons.email_outlined, 'Email Support', 'support@manutkopi.com'),
              const SizedBox(height: 12),
              _buildContactItem(Icons.phone_outlined, 'Customer Service', '+62 812 3456 7890'),
              const SizedBox(height: 12),
              _buildContactItem(Icons.chat_bubble_outline, 'WhatsApp', '+62 812 3456 7890'),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFaqItem(Map<String, String> faq) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey[200]!),
      ),
      child: ExpansionTile(
        title: Text(
          faq['question']!,
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          Text(
            faq['answer']!,
            style: TextStyle(color: Colors.grey[600], height: 1.5),
          ),
        ],
      ),
    );
  }

  Widget _buildContactItem(IconData icon, String title, String subtitle) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppColors.primary.withOpacity(0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: AppColors.primary),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppTextStyles.bodyLarge.copyWith(fontWeight: FontWeight.bold)),
                const SizedBox(height: 2),
                Text(subtitle, style: AppTextStyles.bodyMedium.copyWith(color: Colors.grey[600])),
              ],
            ),
          ),
          const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey),
        ],
      ),
    );
  }
}
