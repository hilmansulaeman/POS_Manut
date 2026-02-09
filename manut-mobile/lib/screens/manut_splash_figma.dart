import 'package:flutter/material.dart';
import 'auth/login_screen.dart';

/// This widget implements the Figma splash design for Manut Kopi.
/// All layout, colors, and shadows are adapted to Flutter from the Figma export.
class ManutSplashFigma extends StatelessWidget {
  const ManutSplashFigma({super.key});

  @override
  Widget build(BuildContext context) {
    // Navigate to Login Screen after 3 seconds
    Future.delayed(const Duration(seconds: 3), () {
      if (context.mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
        );
      }
    });

    return Scaffold(
      backgroundColor: const Color(0xFF033F24), // Primary/Y500 from Figma
      body: Center(
        child: SizedBox(
          width: 390,
          height: 853.13,
          child: Stack(
            alignment: Alignment.center,
            children: [
              // Background Pattern (Optional: keep solid for now or use splash_bg.png)
              // Positioned.fill(
              //   child: Image.asset(
              //     'assets/images/splash_bg.png',
              //     fit: BoxFit.cover,
              //     opacity: const AlwaysStoppedAnimation(0.1),
              //   ),
              // ),
              
              // Logo Group
              Positioned(
                top: 250,
                left: 0,
                right: 0,
                child: Column(
                  children: [
                    // Main Logo
                    Container(
                      padding: const EdgeInsets.all(20),
                      child: Image.asset(
                        'assets/images/logo.png',
                        width: 180,
                        height: 180,
                        fit: BoxFit.contain,
                      ),
                    ),
                    const SizedBox(height: 20),
                    // Brand Name
                    
                    const SizedBox(height: 10),
                    // Tagline or decorative line
                    Container(
                      width: 50,
                      height: 4,
                      decoration: BoxDecoration(
                        color: const Color(0xFFD4AF37),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ],
                ),
              ),

              // Bottom Element/Loading
              Positioned(
                bottom: 80,
                child: Column(
                  children: [
                    const CircularProgressIndicator(
                      valueColor: AlwaysStoppedAnimation<Color>(Color(0xFFD4AF37)),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      'Preparing your coffee experience...',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 12,
                        letterSpacing: 1,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

