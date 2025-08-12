# 2048 Media Game

A feature-rich Electron-based version of the classic 2048 puzzle game with integrated media management, file operations, and advanced save functionality.

![2048 Game Preview](https://img.shields.io/badge/Platform-Electron-brightgreen) ![Node.js](https://img.shields.io/badge/Node.js-Runtime-green) ![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow) ![CSS](https://img.shields.io/badge/CSS-3-blue)

## Features

### Core Game Features
- **6x6 Grid**: Larger playing field than traditional 2048
- **Media Integration**: Use your own photos, GIFs, and videos as tile backgrounds
- **Dynamic Media Rotation**: Automatically change tile media based on score thresholds
- **Focus Mode**: Immersive gameplay with background media overlay
- **Video Support**: Full video playback with controls in media view

### File Management
- **Folder Selection**: Load entire media folders at once
- **File Deletion**: Delete unwanted media files directly from the game
- **Drag & Drop Support**: Easy media file management
- **Multiple Format Support**: JPEG, PNG, GIF, MP4, WebM, and more

### Advanced Save System
- **JSON Save Files**: Persistent game state saved as readable JSON
- **Timestamped Saves**: Multiple save files with automatic timestamps
- **Import/Export**: Load saves from external JSON files
- **Web Migration**: Import saves from web browser localStorage
- **Save Management**: View, list, and manage all save files
- **Cross-Platform**: Works on macOS, Windows, and Linux

### Desktop Integration
- **Electron-Powered**: Native desktop application experience
- **System File Operations**: Real file system integration
- **Finder/Explorer Integration**: Open files in system file manager
- **Confirmation Dialogs**: Safe file deletion with user confirmation

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Setup
1. Clone or download the project files
2. Navigate to the project directory
3. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application
```bash
# Development mode
npm start

# Or with development flag
npm run dev
```

## Building Distributables

### Build for your current platform
```bash
npm run build
```

### Build for specific platforms
```bash
# macOS (DMG and ZIP)
npm run build-mac

# Windows (NSIS installer and portable)
npm run build-win

# Linux (AppImage, DEB, and RPM)
npm run build-linux

# All platforms
npm run build-all
```

### Build outputs
Built applications will be in the `dist/` folder:
- **macOS**: `.zip` archives (Intel and Apple Silicon)
- **Windows**: `.exe` installer and portable executable
- **Linux**: `.AppImage` and `.deb` packages

## Usage

### Getting Started
1. Launch the application
2. Click "Select Media Folder" to choose a folder containing images/videos
3. Start playing! Use arrow keys or WASD to move tiles
4. Media will appear as backgrounds on numbered tiles

### Controls
- **Arrow Keys** or **WASD**: Move tiles
- **Ctrl+Z** (Cmd+Z on Mac): Undo last move
- **Click tiles**: Delete the media file associated with that tile
- **Delete File button**: Remove the currently displayed media file

### Save Management
- **Save Game**: Store current progress to JSON file
- **Load Game**: Restore from the latest save
- **Import Save**: Load a save from any JSON file
- **List Saves**: View all available save files with metadata
- **Saves Folder**: Open the saves directory in your file manager

### Media Features
- **Media Fullscreen**: View current media in fullscreen mode
- **Focus Mode**: Play with media as background overlay
- **Media Rotation**: Auto-rotate tile media every 10k or 15k points
- **Add More Media**: Supplement your collection with additional folders/files

## File Structure

```
2048-media-game/
├── main.js           # Electron main process
├── preload.js        # Secure IPC bridge
├── index.html        # Main application UI
├── script.js         # Game logic and UI interactions
├── style.css         # Application styling
├── package.json      # Project configuration
├── assets/           # Application icons and resources
└── dist/            # Built applications (after building)
```

## Save File Format

Save files are stored as JSON with the following structure:
```json
{
  "gameState": {
    "grid": [[2,0,4,0,0,0],...],
    "score": 1234,
    "bestScore": 5678
  },
  "highestTileAchieved": 128,
  "has128Achieved": true,
  "mediaRotationSetting": "10k",
  "timestamp": 1699123456789,
  "version": "2.0",
  "platform": "electron"
}
```

## Supported Media Formats

### Images
- JPEG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif) - with animation support
- WebP (.webp)
- BMP (.bmp)

### Videos
- MP4 (.mp4)
- WebM (.webm)
- OGV (.ogv)
- MOV (.mov) - platform dependent

## System Requirements

- **macOS**: 10.11 or later
- **Windows**: Windows 7 or later
- **Linux**: Most modern distributions
- **RAM**: 512MB minimum, 1GB recommended
- **Storage**: 100MB for application, additional space for media files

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

## Troubleshooting

### Media files not loading
- Ensure media files are in supported formats
- Check file permissions in the selected folder
- Try selecting a different folder or individual files

### Save files not working
- Check that the app has write permissions to the user data folder
- Try running as administrator (Windows) if permission issues persist
- Manually navigate to saves folder to verify file creation

### Performance issues
- Large video files may impact performance
- Consider using smaller/compressed media files
- Close other memory-intensive applications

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
