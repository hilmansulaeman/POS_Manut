import 'package:flutter/material.dart';
import 'dart:async';
import 'package:flutter_svg/flutter_svg.dart';
import '../services/api_service.dart';
import 'home_screen.dart';
import 'auth/login_screen.dart'; // Ensure this exists or use whatever is appropriate
import '../constants/app_styles.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scaleAnimation;
  final ApiService _apiService = ApiService();

  @override
  void initState() {
    super.initState();
    
    // Setup animations
    _controller = AnimationController(
      duration: const Duration(milliseconds: 2000),
      vsync: this,
    );
    
    _scaleAnimation = Tween<double>(begin: 0.8, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: Curves.elasticOut,
      ),
    );
    
    _controller.forward();
    
    // Navigate
    _checkSessionAndNavigate();
  }

  Future<void> _checkSessionAndNavigate() async {
    // Artificial delay for splash screen visibility
    await Future.delayed(const Duration(seconds: 3));
    
    if (!mounted) return;

    bool loggedIn = await _apiService.isLoggedIn();
    
    if (loggedIn) {
       Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const HomeScreen()),
      );
    } else {
       // If LoginScreen handles 'guest' or 'register', go there. 
       // If you want to force login, go to LoginScreen.
       // Based on previous flow, it seemed to go to HomeScreen directly? 
       // But usually apps go to Login if not logged in.
       // Let's assume LoginScreen is the entry point for guests too if implemented, 
       // OR if HomeScreen is public, go there.
       // Checking previous history: LoginScreen exists.
       Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // Screen size
    final Size size = MediaQuery.of(context).size;

    return Scaffold(
      backgroundColor: const Color(0xFF313131),
      body: Stack(
        children: [
          // Background SVG
          SizedBox(
            width: size.width,
            height: size.height,
            child: SvgPicture.asset(
              'assets/images/bg_splashscreen.svg',
              fit: BoxFit.cover,
            ),
          ),
          
          // Centered Logo and Text
          Center(
            child: ScaleTransition(
              scale: _scaleAnimation,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Image.asset(
                    'assets/images/logo.png',
                    width: 120, // Slightly smaller to match proportion
                    height: 120,
                    fit: BoxFit.contain,
                  ),
                  const SizedBox(height: 16),
                  
                ],
              ),
            ),
          ),
          
          // Optional: Loading Indicator at bottom (if design requires, otherwise can remove)
          // Positioned(
          //   bottom: 60,
          //   left: 0,
          //   right: 0,
          //   child: Center(
          //     child: CircularProgressIndicator(
          //       valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
          //     ),
          //   ),
          // ),
        ],
      ),
    );
  }
}
