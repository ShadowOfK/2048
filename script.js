// Wait for DOM to be loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing game...');
    
    // Add file input event listeners
    const folderInput = document.getElementById('folderInput');
    const additionalFolderInput = document.getElementById('additionalFolderInput');
    const filesInput = document.getElementById('filesInput');
    const clearMediaBtn = document.getElementById('clearMediaBtn');
    const deleteFromGameBtn = document.getElementById('deleteFromGameBtn');
    
    if (folderInput) {
        folderInput.addEventListener('change', handleFiles);
    }
    if (additionalFolderInput) {
        additionalFolderInput.addEventListener('change', handleAdditionalFiles);
    }
    if (filesInput) {
        filesInput.addEventListener('change', handleAdditionalFiles);
    }
    if (clearMediaBtn) {
        clearMediaBtn.addEventListener('click', clearAllMedia);
    }
    if (deleteFromGameBtn) {
        deleteFromGameBtn.addEventListener('click', deleteCurrentMediaFile);
    }
    
    // Set up other event listeners
    setupEventListeners();
    
    // Initialize the game
    initGame();
    
    console.log('Game initialized successfully');
});

let mediaFiles = [];
let shownMediaFiles = [];
let currentMediaFile = null; // Track currently displayed media file
let currentMediaIndex = -1;
let currentLevel = 2;
let highestTileAchieved = 0;
let score = 0;
let bestScore = 0;
let lastMediaChangeScore = 0;
let has128Achieved = false;
let isVideoMedia = false;
let gameHistory = [];
let isMediaFullscreen = false;
let isFocusMode = false;
let tileBackgrounds = {}; // Store background images for each tile value
let mediaRotationSetting = 'no'; // 'no', '10k', '15k'
let lastRotationScore = 0; // Track last score when media was rotated

function handleFiles(event) {
    // This is the main folder selection - replace existing media
    mediaFiles = Array.from(event.target.files);
    shownMediaFiles = []; // Reset shown files when selecting new primary folder
    
    console.log('Loading files:', mediaFiles.length);
    
    // For Electron, enhance file objects with path information
    if (mediaFiles.length > 0 && window.electronAPI && window.electronAPI.isElectron) {
        console.log('Running in Electron - enhancing file paths');
        
        // Extract base folder path from the first file
        const firstFile = mediaFiles[0];
        console.log('First file:', firstFile.name, 'webkitRelativePath:', firstFile.webkitRelativePath);
        
        if (firstFile.webkitRelativePath) {
            const pathParts = firstFile.webkitRelativePath.split('/');
            if (pathParts.length > 1) {
                pathParts.pop(); // Remove filename
                window.lastSelectedFolderPath = pathParts.join('/');
                console.log('Stored base folder path:', window.lastSelectedFolderPath);
                
                // Also try to determine the absolute base path
                // This is a rough approximation - webkitRelativePath gives us relative paths
                // but we need to construct full paths for deletion
                if (firstFile.webkitRelativePath.includes('/')) {
                    window.selectedFolderName = pathParts[0]; // Get the top-level folder name
                    console.log('Selected folder name:', window.selectedFolderName);
                }
            }
        }
        
        // Enhance each file object with better path information
        mediaFiles = mediaFiles.map(file => {
            // Don't use spread operator as it breaks File object properties
            // Instead, add properties directly to the file object
            if (file.webkitRelativePath) {
                file.fullPath = file.webkitRelativePath;
                file.relativePath = file.webkitRelativePath;
                file.originalWebkitRelativePath = file.webkitRelativePath;
                
                // Try to construct a more complete path
                if (window.lastSelectedFolderPath) {
                    file.constructedPath = file.webkitRelativePath;
                }
                
                console.log(`Enhanced file: ${file.name}`, {
                    webkitRelativePath: file.webkitRelativePath,
                    fullPath: file.fullPath
                });
            } else {
                console.log(`File without webkitRelativePath: ${file.name}`);
            }
            
            return file;
        });
    }
    
    processMediaFiles();
}

function handleAdditionalFiles(event) {
    // This adds to existing media files
    const newFiles = Array.from(event.target.files);
    
    // Filter out duplicates based on file name and size (best we can do without full path comparison)
    const uniqueNewFiles = newFiles.filter(newFile => 
        !mediaFiles.some(existingFile => 
            existingFile.name === newFile.name && 
            existingFile.size === newFile.size && 
            existingFile.type === newFile.type
        )
    );
    
    if (uniqueNewFiles.length > 0) {
        mediaFiles = [...mediaFiles, ...uniqueNewFiles];
        processMediaFiles();
        
        // Show notification of how many files were added
        const notification = document.createElement('div');
        notification.textContent = `Added ${uniqueNewFiles.length} new media files!`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #27ae60;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 10000;
            font-weight: bold;
        `;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    } else {
        // Show notification that no new files were added
        const notification = document.createElement('div');
        notification.textContent = 'No new files added (duplicates filtered out)';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #f39c12;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 10000;
            font-weight: bold;
        `;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
    
    // Reset the input values so the same files can be selected again if needed
    event.target.value = '';
}

function processMediaFiles() {
    // Filter both image and video files for tile backgrounds
    // Note: GIFs are included as image/* types and work with the same rules as other images
    const mediaFilesForTiles = mediaFiles.filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'));
    if (mediaFilesForTiles.length > 0) {
        assignTileBackgrounds(mediaFilesForTiles);
    }
    updateMediaStatus();
}

function clearAllMedia() {
    if (mediaFiles.length === 0) {
        alert('No media files to clear.');
        return;
    }
    
    if (confirm(`Are you sure you want to clear all ${mediaFiles.length} media files?`)) {
        // Clean up any existing object URLs to prevent memory leaks
        Object.values(tileBackgrounds).forEach(bg => {
            if (bg.url) {
                URL.revokeObjectURL(bg.url);
            }
        });
        
        // Clear media arrays
        mediaFiles = [];
        shownMediaFiles = [];
        currentMediaFile = null;
        tileBackgrounds = {};
        
        // Clear media container
        const mediaContainer = document.getElementById('mediaContainer');
        if (mediaContainer) {
            mediaContainer.innerHTML = '<div class="placeholder"><p>📁 Select a folder with photos, GIFs, and videos</p></div>';
        }
        
        // Reset file inputs
        document.getElementById('folderInput').value = '';
        document.getElementById('additionalFolderInput').value = '';
        document.getElementById('filesInput').value = '';
        
        // Update status and re-render grid
        updateMediaStatus();
        if (gameGrid) {
            renderGrid();
        }
        
        // Show notification
        const notification = document.createElement('div');
        notification.textContent = 'All media files cleared!';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #e74c3c;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 10000;
            font-weight: bold;
        `;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
}

function assignTileBackgrounds(mediaFilesForTiles) {
    // Define tile values that should get backgrounds (extended to support higher values)
    const tileValues = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144, 524288, 1048576, 2097152, 4194304, 8388608, 16777216, 33554432];
    
    // Clear existing backgrounds
    tileBackgrounds = {};
    
    // Create a shuffled copy of media files to ensure unique assignment
    const shuffledMedia = [...mediaFilesForTiles];
    for (let i = shuffledMedia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledMedia[i], shuffledMedia[j]] = [shuffledMedia[j], shuffledMedia[i]];
    }
    
    // Assign unique media to each tile value (cycling through media if more tiles than media)
    tileValues.forEach((value, index) => {
        if (mediaFilesForTiles.length > 0) {
            const mediaIndex = index % shuffledMedia.length;
            const mediaFile = shuffledMedia[mediaIndex];
            tileBackgrounds[value] = {
                url: URL.createObjectURL(mediaFile),
                type: mediaFile.type,
                isVideo: mediaFile.type.startsWith('video/')
            };
        }
    });
    
    // Apply backgrounds immediately if game is already running
    if (gameGrid) {
        renderGrid();
    }
}

function updateMediaStatus() {
    if (mediaFiles.length > 0) {
        const imageCount = mediaFiles.filter(file => file.type.startsWith('image/')).length;
        const videoCount = mediaFiles.filter(file => file.type.startsWith('video/')).length;
        const gifCount = mediaFiles.filter(file => file.type === 'image/gif').length;
        
        let statusText = `Loaded ${mediaFiles.length} media files`;
        if (imageCount > 0 || videoCount > 0) {
            const details = [];
            if (imageCount > 0) {
                if (gifCount > 0) {
                    details.push(`${imageCount} images (${gifCount} GIFs)`);
                } else {
                    details.push(`${imageCount} images`);
                }
            }
            if (videoCount > 0) details.push(`${videoCount} videos`);
            statusText += ` (${details.join(', ')})`;
        }
        statusText += '.';
        
        document.getElementById('mediaStatus').textContent = statusText;
        showRandomMedia();
    } else {
        document.getElementById('mediaStatus').textContent = 'Select media sources to display files.';
    }
}

function showRandomMedia() {
    if (mediaFiles.length > 0) {
        // If all media has been shown, reset the list
        if (shownMediaFiles.length >= mediaFiles.length) {
            shownMediaFiles = [];
        }
        
        // Get unshown media files
        const unshownFiles = mediaFiles.filter(file => !shownMediaFiles.some(shown => shown.name === file.name));
        
        if (unshownFiles.length === 0) {
            // Reset if somehow no unshown files (shouldn't happen with above check)
            shownMediaFiles = [];
            return showRandomMedia();
        }
        
        const randomIndex = Math.floor(Math.random() * unshownFiles.length);
        const file = unshownFiles[randomIndex];
        const url = URL.createObjectURL(file);
        
        // Add to shown files
        shownMediaFiles.push(file);
        
        // Track current media file
        currentMediaFile = file;
        
        // Check if this is a video
        isVideoMedia = file.type.startsWith('video/');
        
        // Remove any existing background media
        const existingMedia = document.querySelector('.background-media');
        if (existingMedia) {
            URL.revokeObjectURL(existingMedia.src);
            existingMedia.remove();
        }
        
        // Remove existing media from media container
        const mediaContainer = document.getElementById('mediaContainer');
        if (mediaContainer) {
            mediaContainer.innerHTML = '';
        }
        
        // Create new media element for left side
        let mediaElement;
        if (file.type.startsWith('image/')) {
            // This includes animated GIFs (image/gif) which will play automatically
            mediaElement = document.createElement('img');
            mediaElement.src = url;
            mediaElement.alt = file.name;
        } else if (file.type.startsWith('video/')) {
            mediaElement = document.createElement('video');
            mediaElement.src = url;
            mediaElement.autoplay = true;
            mediaElement.loop = true;
            mediaElement.muted = false; // Unmuted by default
            mediaElement.controls = true;
        }
        
        if (mediaElement) {
            mediaElement.className = file.type.startsWith('video/') ? 'media-display video' : 'media-display';
            mediaElement.id = 'currentMedia';
            mediaContainer.appendChild(mediaElement);
        }
        
        // Update media info
        document.getElementById('mediaStatus').textContent = `${file.name} (${shownMediaFiles.length}/${mediaFiles.length})`;
        document.getElementById('currentLevel').textContent = isVideoMedia ? '📹 Video Mode' : `Level ${currentLevel}`;
    }
}

function levelUp() {
    currentLevel = highestTileAchieved;
    document.getElementById('currentLevel').textContent = currentLevel;
    showRandomMedia();
}

function tryAgain() {
    currentLevel = 2;
    highestTileAchieved = 0;
    has128Achieved = false;
    lastMediaChangeScore = 0;
    document.getElementById('currentLevel').textContent = currentLevel;
    hideOverlay();
    initGame();
    showRandomMedia();
}

function showOverlay(title, message) {
    const overlay = document.getElementById('gameOverlay');
    document.getElementById('overlayTitle').textContent = title;
    document.getElementById('overlayMessage').textContent = message;
    overlay.classList.remove('hidden');
}

function hideOverlay() {
    const overlay = document.getElementById('gameOverlay');
    overlay.classList.add('hidden');
}

function toggleGameFullscreen() {
    if (!document.fullscreenElement) {
        // Make the entire document/app fullscreen
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
            document.documentElement.webkitRequestFullscreen();
        } else if (document.documentElement.msRequestFullscreen) {
            document.documentElement.msRequestFullscreen();
        }
    } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
    }
}

function toggleMediaFullscreen() {
    const currentMedia = document.getElementById('currentMedia');
    
    if (!currentMedia) {
        alert('No media loaded. Please select a media folder first.');
        return;
    }
    
    if (!isMediaFullscreen) {
        showMediaModal();
    } else {
        hideMediaModal();
    }
}

function showMediaModal() {
    const currentMedia = document.getElementById('currentMedia');
    if (!currentMedia) return;
    
    isMediaFullscreen = true;
    
    // Create modal overlay
    const modal = document.createElement('div');
    modal.className = 'media-modal-overlay';
    modal.id = 'mediaModalOverlay';
    
    // Create modal content container
    const modalContent = document.createElement('div');
    modalContent.className = 'media-modal-content';
    
    // Clone the current media element for the modal
    const modalMedia = currentMedia.cloneNode(true);
    modalMedia.className = 'media-modal-display';
    modalMedia.id = 'modalMedia';
    
    // If it's a video, ensure it's unmuted and playing
    if (modalMedia.tagName === 'VIDEO') {
        modalMedia.muted = false;
        modalMedia.autoplay = true;
        modalMedia.controls = true;
    }
    
    // Create close button
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.className = 'media-modal-close';
    closeBtn.onclick = hideMediaModal;
    
    // Add click outside to close
    modal.onclick = function(e) {
        if (e.target === modal) {
            hideMediaModal();
        }
    };
    
    // Add escape key to close
    const handleEscape = function(e) {
        if (e.key === 'Escape') {
            hideMediaModal();
        }
    };
    document.addEventListener('keydown', handleEscape);
    modal.setAttribute('data-escape-listener', 'true');
    
    // Assemble modal
    modalContent.appendChild(modalMedia);
    modalContent.appendChild(closeBtn);
    modal.appendChild(modalContent);
    
    // Add to document
    document.body.appendChild(modal);
    
    // Trigger animation
    setTimeout(() => {
        modal.classList.add('visible');
    }, 10);
}

function hideMediaModal() {
    const modal = document.getElementById('mediaModalOverlay');
    if (!modal) return;
    
    isMediaFullscreen = false;
    
    // Remove escape key listener
    if (modal.getAttribute('data-escape-listener')) {
        document.removeEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                hideMediaModal();
            }
        });
    }
    
    // Fade out animation
    modal.classList.remove('visible');
    
    // Remove from DOM after animation
    setTimeout(() => {
        if (modal && modal.parentNode) {
            modal.parentNode.removeChild(modal);
        }
    }, 300);
}

function exitMediaFullscreen() {
    hideMediaModal();
}

function toggleFocusMode() {
    const container = document.querySelector('.container');
    const focusModeBtn = document.getElementById('focusModeBtn');
    
    isFocusMode = !isFocusMode;
    
    if (isFocusMode) {
        container.classList.add('focus-mode');
        focusModeBtn.textContent = '↩️ Exit Focus';
        focusModeBtn.style.background = '#e74c3c';
        
        // Add background media in focus mode
        updateFocusModeBackground();
    } else {
        container.classList.remove('focus-mode');
        focusModeBtn.textContent = '🎯 Focus Mode';
        focusModeBtn.style.background = '#34495e';
        
        // Remove focus mode background
        const focusBackground = document.querySelector('.focus-mode-background');
        if (focusBackground) {
            focusBackground.remove();
        }
    }
}

function updateFocusModeBackground() {
    if (!isFocusMode) return;
    
    const currentMedia = document.getElementById('currentMedia');
    if (!currentMedia) return;
    
    // Remove existing focus mode background
    const existingBackground = document.querySelector('.focus-mode-background');
    if (existingBackground) {
        existingBackground.remove();
    }
    
    // Create new background element
    let backgroundElement;
    if (currentMedia.tagName === 'VIDEO') {
        backgroundElement = document.createElement('video');
        backgroundElement.src = currentMedia.src;
        backgroundElement.autoplay = true;
        backgroundElement.loop = true;
        backgroundElement.muted = true;
        backgroundElement.playsInline = true;
    } else {
        backgroundElement = document.createElement('img');
        backgroundElement.src = currentMedia.src;
        backgroundElement.alt = 'Focus mode background';
    }
    
    backgroundElement.className = 'focus-mode-background';
    document.body.appendChild(backgroundElement);
}

function handleMediaRotationChange() {
    const selectedRotation = document.querySelector('input[name="mediaRotation"]:checked');
    if (selectedRotation) {
        mediaRotationSetting = selectedRotation.value;
        lastRotationScore = gameState.score; // Reset rotation tracking
    }
}

function checkMediaRotation() {
    if (mediaRotationSetting === 'no' || mediaFiles.length === 0) {
        return false; // No rotation needed
    }
    
    const rotationThreshold = mediaRotationSetting === '10k' ? 10000 : 15000;
    const scoreDifference = gameState.score - lastRotationScore;
    
    if (scoreDifference >= rotationThreshold) {
        lastRotationScore = gameState.score;
        // Reassign tile backgrounds with new media assignment
        const mediaFilesForTiles = mediaFiles.filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'));
        if (mediaFilesForTiles.length > 0) {
            assignTileBackgrounds(mediaFilesForTiles);
            return true;
        }
    }
    
    return false;
}

function showCurrentMediaInFinder() {
    if (!currentMediaFile) {
        alert('No media currently displayed.');
        return;
    }
    
    const fileName = currentMediaFile.name;
    
    // Show notification about attempting to show in finder
    const notification = document.createElement('div');
    notification.textContent = `Attempting to show "${fileName}" in Finder...`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #3498db;
        color: white;
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 10000;
        font-weight: bold;
    `;
    document.body.appendChild(notification);
    
    // Try multiple approaches to show file in finder
    let success = false;
    
    try {
        // Method 1: Try to use File System Access API (very limited browser support)
        if ('showDirectoryPicker' in window) {
            console.log('File System Access API available, but cannot directly show specific files');
        }
        
        // Method 2: Try to use showOpenFilePicker (also very limited)
        if ('showOpenFilePicker' in window) {
            console.log('showOpenFilePicker available, but cannot show existing files');
        }
        
        // Method 3: For Electron apps (if this were running in Electron)
        if (typeof require !== 'undefined') {
            try {
                const { shell } = require('electron');
                shell.showItemInFolder(currentMediaFile.path || fileName);
                success = true;
            } catch (e) {
                console.log('Not running in Electron');
            }
        }
        
        // Method 4: Try Node.js approach (won't work in browsers)
        if (typeof process !== 'undefined' && process.versions && process.versions.node) {
            const { exec } = require('child_process');
            const os = require('os');
            
            if (os.platform() === 'darwin') {
                // macOS - open in Finder
                exec(`open -R "${fileName}"`);
            } else if (os.platform() === 'win32') {
                // Windows - open in Explorer
                exec(`explorer /select,"${fileName}"`);
            } else {
                // Linux - open containing directory
                exec(`xdg-open .`);
            }
            success = true;
        }
        
    } catch (error) {
        console.log('Show in finder error:', error);
    }
    
    // Update notification based on success
    setTimeout(() => {
        if (notification.parentNode) {
            if (success) {
                notification.textContent = `Opened "${fileName}" in system file manager!`;
                notification.style.background = '#27ae60';
            } else {
                notification.textContent = `Cannot show "${fileName}" in Finder (browser limitation)`;
                notification.style.background = '#f39c12';
            }
            
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 3000);
        }
    }, 1000);
}

function showCellMediaInFinder(tileValue) {
    if (!tileBackgrounds[tileValue]) {
        return; // No media assigned to this tile
    }
    
    // Since we can't easily identify which specific file corresponds to this tile,
    // we'll show the current media file instead as a best approximation
    if (currentMediaFile) {
        showCurrentMediaInFinder();
    } else {
        // Show notification that we can't identify the specific file
        const notification = document.createElement('div');
        notification.textContent = `Cannot identify specific file for ${tileValue} tile`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #f39c12;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 10000;
            font-weight: bold;
        `;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
}

async function deleteCurrentMediaFile() {
    if (!currentMediaFile) {
        alert('No media currently displayed to delete.');
        return;
    }
    
    const fileName = currentMediaFile.name;
    
    // Show loading notification
    const notification = document.createElement('div');
    notification.textContent = `Attempting to delete "${fileName}"...`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #e74c3c;
        color: white;
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 10000;
        font-weight: bold;
    `;
    document.body.appendChild(notification);
    
    let success = false;
    let errorMessage = 'Browser security restrictions prevent file deletion';
    
    try {
        // Check if we're in Electron with proper API access
        if (typeof window !== 'undefined' && window.electronAPI && window.electronAPI.isElectron) {
            try {
                // Try multiple path resolution approaches
                let filePath = null;
                
                // Method 1: Use stored fullPath if available (added by our file handler)
                if (currentMediaFile.fullPath) {
                    filePath = currentMediaFile.fullPath;
                    console.log('Using fullPath:', filePath);
                }
                // Method 2: Use webkitRelativePath (from folder selection)
                else if (currentMediaFile.webkitRelativePath) {
                    filePath = currentMediaFile.webkitRelativePath;
                    console.log('Using webkitRelativePath:', filePath);
                }
                // Method 3: Try to construct path from known base (if we stored it)
                else if (window.lastSelectedFolderPath) {
                    filePath = `${window.lastSelectedFolderPath}/${currentMediaFile.name}`;
                    console.log('Using constructed path:', filePath);
                }
                // Method 4: Just use filename (will likely fail but worth trying)
                else {
                    filePath = currentMediaFile.name;
                    console.log('Using filename only:', filePath);
                }
                
                console.log('Attempting to delete file:', filePath);
                
                const result = await window.electronAPI.deleteFile(filePath);
                
                if (result.success) {
                    success = true;
                } else {
                    errorMessage = result.message || 'File deletion failed';
                }
            } catch (e) {
                errorMessage = `Electron API error: ${e.message}`;
                console.log('Electron API delete failed:', e);
            }
        }
        // Legacy fallback methods for other environments
        else if (typeof require !== 'undefined') {
            try {
                const fs = require('fs');
                const path = require('path');
                
                if (currentMediaFile.path) {
                    fs.unlinkSync(currentMediaFile.path);
                    success = true;
                } else {
                    errorMessage = 'File path not available for deletion';
                }
            } catch (e) {
                errorMessage = `File system error: ${e.message}`;
                console.log('Direct fs delete failed:', e);
            }
        }
        
    } catch (error) {
        errorMessage = `Delete operation failed: ${error.message}`;
        console.log('Delete file error:', error);
    }
    
    // Update notification based on success
    setTimeout(() => {
        if (notification.parentNode) {
            if (success) {
                // File successfully deleted - remove from game
                removeCurrentMediaFromGame();
                
                notification.textContent = `"${fileName}" deleted successfully!`;
                notification.style.background = '#27ae60';
            } else {
                notification.textContent = `Cannot delete "${fileName}": ${errorMessage}`;
                notification.style.background = '#f39c12';
                
                // Show additional help message for browser users
                if (errorMessage.includes('Browser security')) {
                    setTimeout(() => {
                        const helpNotification = document.createElement('div');
                        helpNotification.textContent = 'Tip: Run as Electron app for file deletion capabilities';
                        helpNotification.style.cssText = `
                            position: fixed;
                            top: 60px;
                            right: 20px;
                            background: #3498db;
                            color: white;
                            padding: 8px 16px;
                            border-radius: 5px;
                            z-index: 10000;
                            font-size: 12px;
                        `;
                        document.body.appendChild(helpNotification);
                        
                        setTimeout(() => {
                            if (helpNotification.parentNode) {
                                helpNotification.parentNode.removeChild(helpNotification);
                            }
                        }, 5000);
                    }, 1000);
                }
            }
            
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 4000);
        }
    }, 1000);
}

function removeCurrentMediaFromGame() {
    if (!currentMediaFile) {
        return;
    }
    
    const fileToRemove = currentMediaFile;
    
    // Remove from media arrays
    mediaFiles = mediaFiles.filter(file => 
        !(file.name === fileToRemove.name && 
          file.size === fileToRemove.size && 
          file.type === fileToRemove.type)
    );
    
    shownMediaFiles = shownMediaFiles.filter(file => 
        !(file.name === fileToRemove.name && 
          file.size === fileToRemove.size && 
          file.type === fileToRemove.type)
    );
    
    // Find and revoke object URLs for any tile backgrounds that use this file
    Object.keys(tileBackgrounds).forEach(tileValue => {
        const bg = tileBackgrounds[tileValue];
        if (bg && bg.url) {
            // Since we can't easily match the file to the background, we'll check by URL pattern
            // This is a limitation of the browser file system approach
            URL.revokeObjectURL(bg.url);
        }
    });
    
    // Reassign tile backgrounds with remaining media
    const remainingMediaForTiles = mediaFiles.filter(file => 
        file.type.startsWith('image/') || file.type.startsWith('video/')
    );
    
    if (remainingMediaForTiles.length > 0) {
        assignTileBackgrounds(remainingMediaForTiles);
    } else {
        // No media left, clear all backgrounds
        tileBackgrounds = {};
    }
    
    // Clear current media
    currentMediaFile = null;
    
    // Show next media or clear display
    if (mediaFiles.length > 0) {
        showRandomMedia();
    } else {
        // No media left, show placeholder
        const mediaContainer = document.getElementById('mediaContainer');
        if (mediaContainer) {
            mediaContainer.innerHTML = '<div class="placeholder"><p>📁 No media files remaining</p></div>';
        }
        document.getElementById('mediaStatus').textContent = 'All media files have been removed.';
    }
    
    // Update focus mode background if active
    if (isFocusMode) {
        updateFocusModeBackground();
    }
    
    // Re-render grid with updated backgrounds
    if (gameGrid) {
        renderGrid();
    }
}

function deleteCellMedia(tileValue) {
    if (!tileBackgrounds[tileValue]) {
        return; // No media assigned to this tile
    }
    
    // Since we can't easily identify which specific file corresponds to this tile,
    // we'll delete the current media file instead as requested
    if (!currentMediaFile) {
        // Show notification that we can't identify the specific file
        const notification = document.createElement('div');
        notification.textContent = `No current media to delete for ${tileValue} tile`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #f39c12;
            color: white;
            padding: 10px 20px;
            border-radius: 5px;
            z-index: 10000;
            font-weight: bold;
        `;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
        return;
    }
    
    const fileName = currentMediaFile.name;
    
    // Confirm deletion
    if (!confirm(`Delete "${fileName}" from your computer?\n\nThis action cannot be undone!\n(Clicked on ${tileValue} tile)`)) {
        return;
    }
    
    // Show loading notification
    const notification = document.createElement('div');
    notification.textContent = `Deleting "${fileName}" (from ${tileValue} tile)...`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #e74c3c;
        color: white;
        padding: 10px 20px;
        border-radius: 5px;
        z-index: 10000;
        font-weight: bold;
    `;
    document.body.appendChild(notification);
    
    let success = false;
    let errorMessage = 'Browser security restrictions prevent file deletion';
    
    try {
        // Method 1: For Electron apps
        if (typeof require !== 'undefined') {
            try {
                const fs = require('fs');
                const path = require('path');
                
                if (currentMediaFile.path) {
                    fs.unlinkSync(currentMediaFile.path);
                    success = true;
                } else {
                    errorMessage = 'File path not available for deletion';
                }
            } catch (e) {
                errorMessage = `Delete error: ${e.message}`;
                console.log('Electron delete failed:', e);
            }
        }
        
        // Method 2: For Node.js environment
        if (typeof process !== 'undefined' && process.versions && process.versions.node) {
            try {
                const fs = require('fs');
                const path = require('path');
                
                if (currentMediaFile.path) {
                    fs.unlinkSync(currentMediaFile.path);
                    success = true;
                } else {
                    errorMessage = 'File path not available for deletion';
                }
            } catch (e) {
                errorMessage = `Node.js delete error: ${e.message}`;
                console.log('Node.js delete failed:', e);
            }
        }
        
        // Method 3: For environments with custom file system access
        if (typeof window !== 'undefined' && window.electronAPI) {
            try {
                window.electronAPI.deleteFile(currentMediaFile.path || fileName);
                success = true;
            } catch (e) {
                errorMessage = `Electron API delete error: ${e.message}`;
                console.log('Electron API delete failed:', e);
            }
        }
        
    } catch (error) {
        errorMessage = `Delete operation failed: ${error.message}`;
        console.log('Delete file error:', error);
    }
    
    // Update notification and remove media from game
    setTimeout(() => {
        if (notification.parentNode) {
            if (success) {
                // File successfully deleted - remove from game and show next media
                removeCurrentMediaFromGame();
                
                notification.textContent = `"${fileName}" deleted from computer!`;
                notification.style.background = '#27ae60';
                
                // Show notification about next media
                setTimeout(() => {
                    if (mediaFiles.length > 0) {
                        const nextNotification = document.createElement('div');
                        nextNotification.textContent = 'Displaying next media file';
                        nextNotification.style.cssText = `
                            position: fixed;
                            top: 20px;
                            right: 20px;
                            background: #3498db;
                            color: white;
                            padding: 10px 20px;
                            border-radius: 5px;
                            z-index: 10000;
                            font-weight: bold;
                        `;
                        document.body.appendChild(nextNotification);
                        
                        setTimeout(() => {
                            if (nextNotification.parentNode) {
                                nextNotification.parentNode.removeChild(nextNotification);
                            }
                        }, 2000);
                    }
                }, 1000);
            } else {
                notification.textContent = `Cannot delete "${fileName}": ${errorMessage}`;
                notification.style.background = '#f39c12';
            }
            
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 4000);
        }
    }, 1000);
}

// Attach event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Basic game buttons
    const tryAgainBtn = document.getElementById('tryAgainBtn');
    const restartBtn = document.getElementById('restartBtn');
    
    if (tryAgainBtn) tryAgainBtn.addEventListener('click', tryAgain);
    if (restartBtn) restartBtn.addEventListener('click', tryAgain);
    
    // New control buttons
    const undoBtn = document.getElementById('undoBtn');
    const saveBtn = document.getElementById('saveBtn');
    const loadBtn = document.getElementById('loadBtn');
    const importSaveBtn = document.getElementById('importSaveBtn');
    const showSavesBtn = document.getElementById('showSavesBtn');
    const openSavesBtn = document.getElementById('openSavesBtn');
    const gameFullscreenBtn = document.getElementById('gameFullscreenBtn');
    const mediaFullscreenBtn = document.getElementById('mediaFullscreenBtn');
    const focusModeBtn = document.getElementById('focusModeBtn');
    
    if (undoBtn) undoBtn.addEventListener('click', undoMove);
    if (saveBtn) saveBtn.addEventListener('click', saveGame);
    if (loadBtn) loadBtn.addEventListener('click', loadGame);
    if (importSaveBtn) importSaveBtn.addEventListener('click', importSaveFromFile);
    if (showSavesBtn) showSavesBtn.addEventListener('click', showSavesList);
    if (openSavesBtn) openSavesBtn.addEventListener('click', openSavesFolder);
    if (gameFullscreenBtn) gameFullscreenBtn.addEventListener('click', toggleGameFullscreen);
    if (mediaFullscreenBtn) mediaFullscreenBtn.addEventListener('click', toggleMediaFullscreen);
    if (focusModeBtn) focusModeBtn.addEventListener('click', toggleFocusMode);
    
    // Media rotation radio buttons
    const rotationRadios = document.querySelectorAll('input[name="mediaRotation"]');
    rotationRadios.forEach(radio => {
        radio.addEventListener('change', handleMediaRotationChange);
    });
    
    console.log('Event listeners set up successfully');
}

// Game variables
let gameGrid;
let gameState = {
    grid: Array.from({ length: 6 }, () => Array(6).fill(0)),
    score: 0,
    bestScore: parseInt(localStorage.getItem('bestScore')) || 0,
    gameOver: false,
    won: false
};

function initGame() {
    gameGrid = document.getElementById('gameGrid');
    
    // Reset game state
    gameState.grid = Array.from({ length: 6 }, () => Array(6).fill(0));
    gameState.score = 0;
    gameState.gameOver = false;
    gameState.won = false;
    
    // Update UI
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('best').textContent = gameState.bestScore;
    
    // Add two initial tiles
    addRandomTile();
    addRandomTile();
    
    renderGrid();

    // Remove existing event listener first
    document.removeEventListener('keydown', handleKeypress);
    // Listen for arrow keys
    document.addEventListener('keydown', handleKeypress);
}

function addRandomTile() {
    const emptyTiles = [];
    
    gameState.grid.forEach((row, rowIndex) => {
        row.forEach((tile, colIndex) => {
            if (tile === 0) emptyTiles.push({ rowIndex, colIndex });
        });
    });
    
    if (emptyTiles.length > 0) {
        const { rowIndex, colIndex } = emptyTiles[Math.floor(Math.random() * emptyTiles.length)];
        gameState.grid[rowIndex][colIndex] = Math.random() < 0.9 ? 2 : 4;
    }
}

function renderGrid() {
    // Store existing video elements in an array to handle multiple instances
    const existingVideos = [];
    const currentTiles = gameGrid.querySelectorAll('.tile');
    
    currentTiles.forEach((tile) => {
        const video = tile.querySelector('video');
        if (video && video.src) {
            // Store each video element individually with its state
            existingVideos.push({
                element: video,
                src: video.src,
                currentTime: video.currentTime,
                paused: video.paused,
                used: false
            });
        }
    });
    
    gameGrid.innerHTML = '';
    
    gameState.grid.forEach(row => {
        row.forEach(tile => {
            const tileDiv = document.createElement('div');
            tileDiv.className = tile > 0 ? `tile tile-${tile}` : 'tile';
            tileDiv.textContent = tile > 0 ? tile : '';
            
            // Apply background media if available for this tile value
            if (tile > 0 && tileBackgrounds[tile]) {
                const media = tileBackgrounds[tile];
                
                // Add click handler for deleting cell media (only for tiles with media)
                tileDiv.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    deleteCellMedia(tile);
                });
                
                // Add visual indicator for clickable tiles with media
                tileDiv.style.cursor = 'pointer';
                tileDiv.title = `Click to delete media file from computer (${tile} tile)`;
                
                if (media.isVideo) {
                    let videoElement;
                    
                    // Find an unused video element with matching src
                    const availableVideo = existingVideos.find(v => v.src === media.url && !v.used);
                    
                    if (availableVideo) {
                        // Reuse existing video element
                        videoElement = availableVideo.element;
                        availableVideo.used = true; // Mark as used
                    } else {
                        // Create new video element
                        videoElement = document.createElement('video');
                        videoElement.src = media.url;
                        videoElement.autoplay = true;
                        videoElement.loop = true;
                        videoElement.muted = true; // Always muted for background videos
                        videoElement.playsInline = true; // Better mobile support
                        videoElement.preload = 'metadata'; // Optimize loading
                    }
                    
                    // Ensure video is always muted in cells
                    videoElement.muted = true;
                    
                    // Set video styles
                    videoElement.style.position = 'absolute';
                    videoElement.style.top = '0';
                    videoElement.style.left = '0';
                    videoElement.style.width = '100%';
                    videoElement.style.height = '100%';
                    videoElement.style.objectFit = 'cover';
                    videoElement.style.zIndex = '-1';
                    videoElement.style.borderRadius = '5px';
                    videoElement.style.pointerEvents = 'none'; // Prevent interaction
                    
                    // Make tile position relative to contain the video and set transparent background
                    tileDiv.style.position = 'relative';
                    tileDiv.style.backgroundColor = 'transparent';
                    tileDiv.appendChild(videoElement);
                    
                    // Ensure video continues playing if it was playing before
                    if (availableVideo && !availableVideo.paused) {
                        videoElement.play().catch(() => {
                            // Ignore play errors (autoplay restrictions)
                        });
                    }
                } else {
                    // Use background image for image files
                    tileDiv.style.backgroundImage = `url(${media.url})`;
                    tileDiv.style.backgroundSize = 'cover';
                    tileDiv.style.backgroundPosition = 'center';
                    tileDiv.style.backgroundRepeat = 'no-repeat';
                }
            }
            
            gameGrid.appendChild(tileDiv);
        });
    });
}

function saveGameState() {
    const state = {
        grid: JSON.parse(JSON.stringify(gameState.grid)),
        score: gameState.score,
        highestTileAchieved: highestTileAchieved,
        has128Achieved: has128Achieved,
        lastMediaChangeScore: lastMediaChangeScore,
        isVideoMedia: isVideoMedia
    };
    gameHistory.push(state);
    
    // Keep only last 10 moves to prevent memory issues
    if (gameHistory.length > 10) {
        gameHistory.shift();
    }
}

function undoMove() {
    if (gameHistory.length > 0 && !gameState.gameOver) {
        const previousState = gameHistory.pop();
        gameState.grid = previousState.grid;
        gameState.score = previousState.score;
        highestTileAchieved = previousState.highestTileAchieved;
        has128Achieved = previousState.has128Achieved;
        lastMediaChangeScore = previousState.lastMediaChangeScore;
        isVideoMedia = previousState.isVideoMedia;
        
        renderGrid();
        document.getElementById('score').textContent = gameState.score;
        document.getElementById('currentLevel').textContent = isVideoMedia ? '📹 Video Mode' : `Level ${highestTileAchieved || currentLevel}`;
    }
}

async function saveGame() {
    const saveData = {
        gameState: gameState,
        highestTileAchieved: highestTileAchieved,
        has128Achieved: has128Achieved,
        lastMediaChangeScore: lastMediaChangeScore,
        isVideoMedia: isVideoMedia,
        shownMediaFiles: shownMediaFiles.map(file => file.name),
        currentLevel: currentLevel,
        mediaRotationSetting: mediaRotationSetting,
        timestamp: Date.now()
    };
    
    // Check if we're in Electron
    if (window.electronAPI && window.electronAPI.isElectron) {
        try {
            const result = await window.electronAPI.saveGame(saveData);
            if (result.success) {
                alert('Game saved to JSON file successfully!\nSave location: ' + result.currentSavePath);
            } else {
                alert('Failed to save game: ' + result.message);
            }
        } catch (error) {
            alert('Error saving game: ' + error.message);
            console.error('Save error:', error);
        }
    } else {
        // Fallback to localStorage for web version
        localStorage.setItem('2048GameSave', JSON.stringify(saveData));
        alert('Game saved to browser storage successfully!');
    }
}

async function loadGame() {
    // Check if we're in Electron first
    if (window.electronAPI && window.electronAPI.isElectron) {
        try {
            // Try to load from Electron save file
            const result = await window.electronAPI.loadGame();
            if (result.success) {
                loadGameFromData(result.data);
                
                const saveInfo = result.data.migratedFrom ? 
                    `Game loaded from ${result.data.migratedFrom}!` : 
                    'Game loaded from JSON file!';
                alert(saveInfo + `\nScore: ${result.data.gameState.score}`);
                return;
            }
        } catch (error) {
            console.error('Electron load error:', error);
        }
        
        // If no Electron save found, check for web save to migrate
        const webSaveData = localStorage.getItem('2048GameSave');
        if (webSaveData) {
            if (confirm('Found web browser save data. Import it to the Electron app?')) {
                try {
                    const parsedWebSave = JSON.parse(webSaveData);
                    const importResult = await window.electronAPI.importWebSave(parsedWebSave);
                    
                    if (importResult.success) {
                        loadGameFromData(parsedWebSave);
                        alert('Web save imported successfully!\nYou can now use the improved Electron save system.');
                        return;
                    }
                } catch (error) {
                    console.error('Web save migration error:', error);
                }
            }
        }
        
        alert('No saved game found.');
    } else {
        // Web version - use localStorage
        const saveData = localStorage.getItem('2048GameSave');
        if (saveData) {
            const data = JSON.parse(saveData);
            loadGameFromData(data);
            alert('Game loaded from browser storage!');
        } else {
            alert('No saved game found.');
        }
    }
}

async function importSaveFromFile() {
    if (!window.electronAPI || !window.electronAPI.isElectron) {
        alert('JSON import is only available in the Electron version of the app.');
        return;
    }
    
    try {
        const result = await window.electronAPI.loadSaveFromFile();
        
        if (result.success) {
            // Confirm loading the imported save
            const confirmLoad = confirm(
                `Successfully imported save from "${result.fileName}"!\n\n` +
                `Score: ${result.data.gameState.score}\n` +
                `Saved: ${new Date(result.data.timestamp || result.data.savedAt).toLocaleString()}\n\n` +
                'Load this save now?'
            );
            
            if (confirmLoad) {
                loadGameFromData(result.data);
                alert(`Save loaded successfully!\nImported from: ${result.fileName}`);
            } else {
                alert(`Save imported and stored but not loaded.\nYou can find it in your saves folder.`);
            }
        } else {
            if (result.message !== 'No file selected') {
                alert('Failed to import save: ' + result.message);
            }
        }
    } catch (error) {
        console.error('Import save error:', error);
        alert('Error importing save: ' + error.message);
    }
}

async function showSavesList() {
    if (!window.electronAPI || !window.electronAPI.isElectron) {
        alert('Save management is only available in the Electron version of the app.');
        return;
    }
    
    try {
        const result = await window.electronAPI.listSaves();
        
        if (result.success) {
            if (result.saves.length === 0) {
                alert('No save files found.');
                return;
            }
            
            // Create a formatted list of saves
            let savesList = 'Available Save Files:\n\n';
            result.saves.forEach((save, index) => {
                const date = new Date(save.modifiedAt).toLocaleString();
                const sizeKB = Math.round(save.size / 1024 * 100) / 100;
                savesList += `${index + 1}. ${save.filename}\n`;
                savesList += `   Score: ${save.score || 'Unknown'}\n`;
                savesList += `   Modified: ${date}\n`;
                savesList += `   Size: ${sizeKB} KB\n\n`;
            });
            
            alert(savesList);
        } else {
            alert('Failed to list saves: ' + result.message);
        }
    } catch (error) {
        console.error('List saves error:', error);
        alert('Error listing saves: ' + error.message);
    }
}

async function openSavesFolder() {
    if (!window.electronAPI || !window.electronAPI.isElectron) {
        alert('Save folder access is only available in the Electron version of the app.');
        return;
    }
    
    try {
        const result = await window.electronAPI.openSavesFolder();
        if (result.success) {
            // Optional: Show a brief notification
            const notification = document.createElement('div');
            notification.textContent = 'Opened saves folder in Finder!';
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #27ae60;
                color: white;
                padding: 10px 20px;
                border-radius: 5px;
                z-index: 10000;
                font-weight: bold;
            `;
            document.body.appendChild(notification);
            
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 3000);
        }
    } catch (error) {
        console.error('Open saves folder error:', error);
        alert('Error opening saves folder: ' + error.message);
    }
}

function loadGameFromData(data) {
    gameState = data.gameState;
    highestTileAchieved = data.highestTileAchieved;
    has128Achieved = data.has128Achieved;
    lastMediaChangeScore = data.lastMediaChangeScore;
    isVideoMedia = data.isVideoMedia;
    currentLevel = data.currentLevel;
    
    // Restore media rotation setting if available
    if (data.mediaRotationSetting) {
        mediaRotationSetting = data.mediaRotationSetting;
        const radioButton = document.querySelector(`input[name="mediaRotation"][value="${mediaRotationSetting}"]`);
        if (radioButton) {
            radioButton.checked = true;
        }
    }
    
    // Restore shown media files if available
    if (data.shownMediaFiles && mediaFiles.length > 0) {
        shownMediaFiles = mediaFiles.filter(file => data.shownMediaFiles.includes(file.name));
    }
    
    renderGrid();
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('best').textContent = gameState.bestScore;
    document.getElementById('currentLevel').textContent = isVideoMedia ? '📹 Video Mode' : `Level ${currentLevel}`;
}

function handleKeypress(event) {
    if (gameState.gameOver) return;
    
    const code = event.code;
    let moved = false;
    
    event.preventDefault();
    
    // Handle special keys
    if (code === 'KeyZ' && (event.ctrlKey || event.metaKey)) {
        undoMove();
        return;
    }
    
    switch(code) {
        case 'ArrowUp':
        case 'KeyW':
            moved = moveUp();
            break;
        case 'ArrowDown':
        case 'KeyS':
            moved = moveDown();
            break;
        case 'ArrowLeft':
        case 'KeyA':
            moved = moveLeft();
            break;
        case 'ArrowRight':
        case 'KeyD':
            moved = moveRight();
            break;
    }
    
    if (moved) {
        saveGameState(); // Save state before making changes
        addRandomTile();
        renderGrid();
        updateScore();
        
        if (isGameOver()) {
            gameState.gameOver = true;
            showOverlay('Game Over!', `Final Score: ${gameState.score}`);
        }
    }
}

function moveLeft() {
    let moved = false;
    
    for (let row = 0; row < 6; row++) {
        const originalRow = [...gameState.grid[row]];
        const newRow = slideAndMerge(gameState.grid[row]);
        gameState.grid[row] = newRow;
        
        if (JSON.stringify(originalRow) !== JSON.stringify(newRow)) {
            moved = true;
        }
    }
    
    return moved;
}

function moveRight() {
    let moved = false;
    
    for (let row = 0; row < 6; row++) {
        const originalRow = [...gameState.grid[row]];
        const reversedRow = gameState.grid[row].slice().reverse();
        const newRow = slideAndMerge(reversedRow).reverse();
        gameState.grid[row] = newRow;
        
        if (JSON.stringify(originalRow) !== JSON.stringify(newRow)) {
            moved = true;
        }
    }
    
    return moved;
}

function moveUp() {
    let moved = false;
    
    for (let col = 0; col < 6; col++) {
        const column = [];
        for (let row = 0; row < 6; row++) {
            column.push(gameState.grid[row][col]);
        }
        
        const originalColumn = [...column];
        const newColumn = slideAndMerge(column);
        
        for (let row = 0; row < 6; row++) {
            gameState.grid[row][col] = newColumn[row];
        }
        
        if (JSON.stringify(originalColumn) !== JSON.stringify(newColumn)) {
            moved = true;
        }
    }
    
    return moved;
}

function moveDown() {
    let moved = false;
    
    for (let col = 0; col < 6; col++) {
        const column = [];
        for (let row = 0; row < 6; row++) {
            column.push(gameState.grid[row][col]);
        }
        
        const originalColumn = [...column];
        const reversedColumn = column.slice().reverse();
        const newColumn = slideAndMerge(reversedColumn).reverse();
        
        for (let row = 0; row < 6; row++) {
            gameState.grid[row][col] = newColumn[row];
        }
        
        if (JSON.stringify(originalColumn) !== JSON.stringify(newColumn)) {
            moved = true;
        }
    }
    
    return moved;
}

function slideAndMerge(row) {
    const newRow = row.filter(val => val !== 0);
    
    for (let i = 0; i < newRow.length - 1; i++) {
        if (newRow[i] === newRow[i + 1]) {
            newRow[i] *= 2;
            gameState.score += newRow[i];

            // Check if we achieved 128 for the first time
            if (newRow[i] >= 128 && !has128Achieved) {
                has128Achieved = true;
                lastMediaChangeScore = gameState.score;
                levelUp();
            }
            
            // Trigger media update on new highest tile (before 128)
            if (newRow[i] > highestTileAchieved && !has128Achieved) {
                highestTileAchieved = newRow[i];
                levelUp();
            } else if (newRow[i] > highestTileAchieved) {
                highestTileAchieved = newRow[i];
            }

            newRow[i + 1] = 0;
        }
    }
    
    const filtered = newRow.filter(val => val !== 0);
    while (filtered.length < 6) {
        filtered.push(0);
    }
    
    return filtered;
}

function updateScore() {
    document.getElementById('score').textContent = gameState.score;
    
    // Check for media rotation based on score settings
    const mediaRotated = checkMediaRotation();
    
    // Check if we should change media based on score (after achieving 128)
    const scoreNeeded = isVideoMedia ? 3000 : 1000;
    if (has128Achieved && gameState.score - lastMediaChangeScore >= scoreNeeded) {
        lastMediaChangeScore = gameState.score;
        showRandomMedia();
        
        // Update focus mode background if in focus mode
        if (isFocusMode) {
            updateFocusModeBackground();
        }
    }
    
    if (gameState.score > gameState.bestScore) {
        gameState.bestScore = gameState.score;
        localStorage.setItem('bestScore', gameState.bestScore);
        document.getElementById('best').textContent = gameState.bestScore;
    }
}

function isGameOver() {
    // Check for empty tiles
    for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
            if (gameState.grid[row][col] === 0) {
                return false;
            }
        }
    }
    
    // Check for possible merges
    for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
            const current = gameState.grid[row][col];
            if (
                (col < 5 && current === gameState.grid[row][col + 1]) ||
                (row < 5 && current === gameState.grid[row + 1][col])
            ) {
                return false;
            }
        }
    }
    
    return true;
}

function hasWon() {
    // Game continues indefinitely, no win condition
    return false;
}
