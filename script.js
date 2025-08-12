// Wait for DOM to be loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing game...');
    
    // Add file input event listeners
    const folderInput = document.getElementById('folderInput');
    const additionalFolderInput = document.getElementById('additionalFolderInput');
    const filesInput = document.getElementById('filesInput');
    const clearMediaBtn = document.getElementById('clearMediaBtn');
    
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
    
    // Set up other event listeners
    setupEventListeners();
    
    // Initialize the game
    initGame();
    
    console.log('Game initialized successfully');
});

let mediaFiles = [];
let shownMediaFiles = [];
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
    const gameFullscreenBtn = document.getElementById('gameFullscreenBtn');
    const mediaFullscreenBtn = document.getElementById('mediaFullscreenBtn');
    const focusModeBtn = document.getElementById('focusModeBtn');
    
    if (undoBtn) undoBtn.addEventListener('click', undoMove);
    if (saveBtn) saveBtn.addEventListener('click', saveGame);
    if (loadBtn) loadBtn.addEventListener('click', loadGame);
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

function saveGame() {
    const saveData = {
        gameState: gameState,
        highestTileAchieved: highestTileAchieved,
        has128Achieved: has128Achieved,
        lastMediaChangeScore: lastMediaChangeScore,
        isVideoMedia: isVideoMedia,
        shownMediaFiles: shownMediaFiles.map(file => file.name),
        currentLevel: currentLevel,
        timestamp: Date.now()
    };
    localStorage.setItem('2048GameSave', JSON.stringify(saveData));
    alert('Game saved successfully!');
}

function loadGame() {
    const saveData = localStorage.getItem('2048GameSave');
    if (saveData) {
        const data = JSON.parse(saveData);
        gameState = data.gameState;
        highestTileAchieved = data.highestTileAchieved;
        has128Achieved = data.has128Achieved;
        lastMediaChangeScore = data.lastMediaChangeScore;
        isVideoMedia = data.isVideoMedia;
        currentLevel = data.currentLevel;
        
        // Restore shown media files if available
        if (data.shownMediaFiles && mediaFiles.length > 0) {
            shownMediaFiles = mediaFiles.filter(file => data.shownMediaFiles.includes(file.name));
        }
        
        renderGrid();
        document.getElementById('score').textContent = gameState.score;
        document.getElementById('best').textContent = gameState.bestScore;
        document.getElementById('currentLevel').textContent = isVideoMedia ? '📹 Video Mode' : `Level ${currentLevel}`;
        
        alert('Game loaded successfully!');
    } else {
        alert('No saved game found.');
    }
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
