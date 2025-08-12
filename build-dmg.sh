#!/bin/bash

# Sequential DMG Build Script for macOS
# This script builds DMG files one at a time to avoid hdiutil resource conflicts

echo "🍎 Building macOS DMG files sequentially..."
echo "=========================================="

# Clean previous builds
if [ -d "dist" ]; then
    echo "🧹 Cleaning previous builds..."
    rm -rf dist/
fi

# Build Intel DMG first
echo "🔨 Building Intel (x64) DMG..."
echo "Temporarily updating package.json for single arch build..."

# Backup original package.json
cp package.json package.json.backup

# Update package.json to only build x64 DMG
sed 's/"arch": \["x64", "arm64"\]/"arch": ["x64"]/g' package.json > package.json.temp && mv package.json.temp package.json

# Add DMG target back
sed 's/"target": "zip"/"target": "dmg"/g' package.json > package.json.temp && mv package.json.temp package.json

# Build x64 DMG
npx electron-builder --mac --x64

if [ $? -ne 0 ]; then
    echo "❌ Intel DMG build failed"
    mv package.json.backup package.json
    exit 1
fi

echo "✅ Intel DMG build completed"

# Wait for hdiutil to release resources
echo "⏳ Waiting 10 seconds for system resources..."
sleep 10

# Now build ARM64 DMG
echo "🔨 Building ARM64 DMG..."
sed 's/"arch": \["x64"\]/"arch": ["arm64"]/g' package.json > package.json.temp && mv package.json.temp package.json

npx electron-builder --mac --arm64

if [ $? -ne 0 ]; then
    echo "❌ ARM64 DMG build failed"
    mv package.json.backup package.json
    exit 1
fi

echo "✅ ARM64 DMG build completed"

# Restore original package.json
mv package.json.backup package.json

# Also build ZIP files
echo "🔨 Building ZIP files for both architectures..."
npm run build-mac

echo "🎉 All macOS builds completed successfully!"
echo ""
echo "📁 Build artifacts:"
ls -lah dist/ | grep -E '\.(dmg|zip)$'
