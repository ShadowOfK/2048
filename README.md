# 🎮 2048 Game with Media Backgrounds

An enhanced version of the classic 2048 puzzle game featuring dynamic media backgrounds, focus mode, and customizable media rotation settings.

![2048 Game Preview](https://img.shields.io/badge/Game-2048-brightgreen) ![HTML](https://img.shields.io/badge/HTML-5-orange) ![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow) ![CSS](https://img.shields.io/badge/CSS-3-blue)

## ✨ Features

### 🎯 Core Game Features
- **6x6 Grid**: Extended from classic 4x4 for more challenging gameplay
- **Unlimited Tile Values**: Support for tiles up to 33,554,432 and beyond
- **Smooth Animations**: Enhanced visual feedback with tile merging animations
- **Score Tracking**: Real-time score updates with best score persistence
- **Game Controls**: Undo, Save/Load game states, and restart functionality

### 🖼️ Media Integration
- **Dynamic Cell Backgrounds**: Each tile value gets unique image/video backgrounds
- **Mixed Media Support**: Both photos and videos work as tile backgrounds
- **Smart Media Assignment**: Automatic shuffling ensures unique media per tile value
- **Video Optimization**: Muted background videos with smooth playback

### 🎪 Advanced Features
- **Focus Mode**: Hide media panel, center game at 740px × 90vh with background media
- **Media Rotation**: Choose how often cell media rotates (Static, 10k points, 15k points)
- **Fullscreen Support**: Both game and media fullscreen modes
- **Responsive Design**: Optimized for desktop and mobile devices

### 🎨 Visual Enhancements
- **Gradient Backgrounds**: Beautiful color schemes for different tile values
- **Text Shadows**: High contrast text visibility on media backgrounds
- **Smooth Transitions**: Polished animations and hover effects
- **Custom Radio Buttons**: Styled controls matching the game theme

## 🚀 How to Play

### Basic Controls
- **Arrow Keys** or **WASD**: Move tiles in desired direction
- **Ctrl/Cmd + Z**: Undo last move
- **Game Buttons**: Use on-screen controls for save/load/restart

### Getting Started
1. Open `index.html` in your web browser
2. Click "Select Media Folder" to load your photos/videos
3. Choose media rotation settings (optional)
4. Use arrow keys to move tiles and combine matching numbers
5. Try Focus Mode for distraction-free gaming!

### Game Mechanics
- Combine tiles with the same number to create higher values
- Each move adds a new tile (90% chance of 2, 10% chance of 4)
- Game continues indefinitely - see how high you can go!
- Media changes as you reach higher tile values

## 🛠️ Installation

### Option 1: Direct Download
1. Download or clone this repository
2. Open `index.html` in any modern web browser
3. Start playing immediately!

### Option 2: Local Server
```bash
# Using Python 3
python -m http.server 8000

# Using Node.js
npx serve .

# Using PHP
php -S localhost:8000
```

Then visit `http://localhost:8000` in your browser.

## 📁 Project Structure

```
2048/
├── index.html          # Main HTML file
├── style.css           # Styling and animations
├── script.js           # Game logic and media handling
└── README.md          # This file
```

## ⚙️ Configuration Options

### Media Rotation Settings
- **Static (No rotation)**: Media assignments stay fixed throughout the game
- **Every 10k points**: Cell media rotates every 10,000 points for variety
- **Every 15k points**: Cell media rotates every 15,000 points for longer consistency

### Focus Mode
- Activate with the 🎯 Focus Mode button
- Hides media panel and centers the game
- Current media appears as subtle background
- Perfect for concentrated gameplay sessions

## 🎨 Customization

### Adding Your Media
1. **Primary Selection**: Click "Select Media Folder" to choose your main media source
2. **Additional Sources**: Use "+ Add More Folders" to add media from other directories
3. **Individual Files**: Use "+ Add Individual Files" to cherry-pick specific media files
4. **Supported Formats**: Images (.jpg, .png, .gif), Videos (.mp4, .webm, .mov)
5. **Animated GIFs**: Fully supported and will play automatically like videos
6. **Smart Filtering**: Duplicate files are automatically filtered out when adding new sources
7. **Clear All**: Use "Clear All Media" to reset and start over
8. Media will be automatically assigned to different tile values
9. Both the left panel and tile backgrounds will use your media

### Tile Value Colors
Each tile value has unique colors defined in `style.css`:
- **2-64**: Warm earth tones
- **128-2048**: Golden yellows  
- **4096+**: Vibrant colors (red, orange, blue, purple)
- **131072+**: Cool blues and purples
- **Highest values**: Dark themes with high contrast

## 🔧 Technical Details

### Browser Compatibility
- **Chrome/Edge**: Full support including video backgrounds
- **Firefox**: Full support with all features
- **Safari**: Full support on macOS/iOS
- **Mobile**: Responsive design works on tablets and phones

### Performance Optimization
- **Video Reuse**: Existing video elements are reused to prevent glitches
- **Memory Management**: Automatic cleanup of unused media URLs
- **Efficient Rendering**: Smart grid updates minimize DOM manipulation
- **Preloading**: Videos use metadata preloading for faster startup

### File Format Support
- **Images**: JPG, PNG, WebP, BMP
- **Animated GIFs**: Fully supported with automatic animation playback
- **Videos**: MP4, WebM, MOV, AVI (browser-dependent)

## 🎮 Game Strategy Tips

1. **Corner Strategy**: Keep your highest tile in a corner
2. **Build in Rows**: Try to build increasing sequences in rows/columns
3. **Plan Ahead**: Think about tile placement before moving
4. **Use Undo Wisely**: Save undo for critical mistakes
5. **Media Rotation**: Use rotation settings to keep the game visually fresh

## 🐛 Troubleshooting

### Media Not Loading
- Ensure your browser supports the media format
- Check that files aren't corrupted
- Try a different folder with common formats (JPG, MP4)

### Performance Issues
- Reduce video file sizes if experiencing lag
- Use fewer media files if memory usage is high
- Close other browser tabs for better performance

### Mobile Controls
- Swipe gestures work on touch devices
- Use on-screen buttons for game controls
- Focus mode provides better mobile experience

## 🤝 Contributing

Feel free to contribute to this project! Areas for improvement:
- Additional animation effects
- New game modes or variations
- Performance optimizations
- Mobile-specific enhancements
- Additional media format support

## 📄 License

This project is open source. Feel free to use, modify, and distribute as needed.

## 🎊 Acknowledgments

- Inspired by the original 2048 game by Gabriele Cirulli
- Enhanced with modern web technologies and media integration
- Designed for both casual play and extended gaming sessions

---

**Enjoy playing and customizing your 2048 experience! 🎮✨**
