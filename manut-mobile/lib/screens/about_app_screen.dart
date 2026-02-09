import 'package:flutter/material.dart';
import '../constants/app_styles.dart';

class AboutAppScreen extends StatelessWidget {
  const AboutAppScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: const Text('About App', style: AppTextStyles.h2),
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.black),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 120,
                height: 120,
                decoration: BoxDecoration(
                  color: Colors.white, // Changed to white or transparent if logo has bg
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 20, offset: const Offset(0, 10)),
                  ],
                  // Replace with your actual logo asset
                  image: const DecorationImage(
                    image: AssetImage('assets/images/logo.png'), 
                    fit: BoxFit.contain,
                  ),
                ),
              ),
              const SizedBox(height: 24),
              Text('Manut Kopi', style: AppTextStyles.h1.copyWith(color: AppColors.primary)),
              const SizedBox(height: 8),
              const Text('Version 1.0.0', style: TextStyle(color: Colors.grey)),
              const SizedBox(height: 32),
              const Text(
                'Manut Kopi mobile app allows you to order your favorite coffee and snacks directly from your phone. Skip the line and enjoy seamless ordering experience.',
                textAlign: TextAlign.center,
                style: TextStyle(height: 1.5, color: Colors.black54),
              ),
              const Spacer(),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  TextButton(
                    onPressed: () {}, 
                    child: const Text('Terms of Service', style: TextStyle(color: Colors.grey)),
                  ),
                  const Text('•', style: TextStyle(color: Colors.grey)),
                  TextButton(
                    onPressed: () {}, 
                    child: const Text('Privacy Policy', style: TextStyle(color: Colors.grey)),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              const Text(
                '© 2024 Manut Kopi. All rights reserved.',
                style: TextStyle(color: Colors.grey, fontSize: 12),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
