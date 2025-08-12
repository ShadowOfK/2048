#!/bin/bash

# 2048 Media Game Build Script
# This script builds the application for distribution
# Enhanced with improved file deletion for external drives and custom directories

echo "🚀 Building 2048 Media Game with Enhanced Features..."
echo "===================================================="
echo "📁 Improved file search: ~/cmd/, external drives, all platforms"
echo "💾 Advanced save system: JSON import/export, web migration"
echo "🖥️  Cross-platform: macOS (Intel + ARM64), Windows, Linux"
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Clean previous builds
if [ -d "dist" ]; then
    echo "🧹 Cleaning previous builds..."
    rm -rf dist/
fi

# Build for current platform
echo "🔨 Building for current platform..."
npm run build

# Check if build was successful
if [ $? -eq 0 ]; then
    echo "✅ Build completed successfully!"
    echo ""
    echo "📁 Build artifacts are in the 'dist' folder:"
    ls -la dist/ | grep -E '\.(dmg|zip|exe|AppImage|deb|rpm)$'
    echo ""
    echo "🎮 You can now distribute these files!"
else
    echo "❌ Build failed. Check the error messages above."
    exit 1
fi
