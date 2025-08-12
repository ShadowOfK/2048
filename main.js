const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false,
            preload: path.join(__dirname, 'preload.js')
        },
        icon: path.join(__dirname, 'assets/icon.png'), // Optional: add an icon
        title: '2048 Media Game',
        show: false // Don't show until ready
    });

    mainWindow.loadFile('index.html');

    // Show window when ready to prevent visual flash
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Optional: Open DevTools in development
    // mainWindow.webContents.openDevTools();

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// Handle file deletion requests from renderer process
ipcMain.handle('delete-file', async (event, filePath) => {
    try {
        let fullPath = null;
        
        console.log('Attempting to delete file:', filePath);
        
        // Method 1: If it's already an absolute path, use it directly
        if (path.isAbsolute(filePath) && fs.existsSync(filePath)) {
            fullPath = filePath;
            console.log('Using absolute path:', fullPath);
        }
        // Method 2: Try to construct absolute path from webkitRelativePath
        else if (filePath.includes('/')) {
            // This is likely a webkitRelativePath, we need to find the base directory
            // Try to resolve it relative to common mount points and directories
            const pathParts = filePath.split('/');
            const topLevelFolder = pathParts[0];
            
            const possibleBasePaths = [
                app.getPath('home'), // ~/
                app.getPath('desktop'), // ~/Desktop
                app.getPath('downloads'), // ~/Downloads
                app.getPath('documents'), // ~/Documents
                app.getPath('pictures'), // ~/Pictures
                path.join(app.getPath('home'), 'cmd'), // ~/cmd/
                '/Volumes', // External drives on macOS
                '/media', // External drives on Linux
                'D:\\', 'E:\\', 'F:\\', 'G:\\', 'H:\\', // Windows drive letters
                process.cwd(), // Current working directory
                '/' // Root directory (last resort)
            ];
            
            // Also try to find mounted external drives dynamically
            try {
                if (process.platform === 'darwin') {
                    // On macOS, check /Volumes for external drives
                    const volumes = fs.readdirSync('/Volumes').map(vol => path.join('/Volumes', vol));
                    possibleBasePaths.push(...volumes);
                } else if (process.platform === 'win32') {
                    // On Windows, check all drive letters
                    for (let letter = 'C'.charCodeAt(0); letter <= 'Z'.charCodeAt(0); letter++) {
                        const driveLetter = String.fromCharCode(letter);
                        const drivePath = `${driveLetter}:\\`;
                        if (fs.existsSync(drivePath)) {
                            possibleBasePaths.push(drivePath);
                            // Also add common Windows folders on each drive
                            const commonPaths = [
                                path.join(drivePath, 'Users'),
                                path.join(drivePath, 'cmd')
                            ];
                            commonPaths.forEach(p => {
                                if (fs.existsSync(p)) possibleBasePaths.push(p);
                            });
                        }
                    }
                } else if (process.platform === 'linux') {
                    // On Linux, check common mount points
                    const mountPoints = ['/media', '/mnt', '/run/media'];
                    for (const mountPoint of mountPoints) {
                        if (fs.existsSync(mountPoint)) {
                            try {
                                const mounts = fs.readdirSync(mountPoint);
                                mounts.forEach(mount => {
                                    const mountPath = path.join(mountPoint, mount);
                                    if (fs.statSync(mountPath).isDirectory()) {
                                        possibleBasePaths.push(mountPath);
                                    }
                                });
                            } catch (e) {
                                // Ignore errors reading mount points
                            }
                        }
                    }
                }
            } catch (e) {
                console.log('Could not scan for external drives:', e.message);
            }
            
            console.log(`Searching for file with relative path: ${filePath}`);
            console.log(`Top-level folder: ${topLevelFolder}`);
            
            for (const basePath of possibleBasePaths) {
                try {
                    if (!fs.existsSync(basePath)) continue;
                    
                    // Method 2a: Try direct join
                    const directPath = path.join(basePath, filePath);
                    if (fs.existsSync(directPath)) {
                        fullPath = directPath;
                        console.log('✓ Found file at:', fullPath);
                        break;
                    }
                    
                    // Method 2b: Look for the top-level folder in this base path
                    const topLevelPath = path.join(basePath, topLevelFolder);
                    if (fs.existsSync(topLevelPath) && fs.statSync(topLevelPath).isDirectory()) {
                        const fullTestPath = path.join(basePath, filePath);
                        if (fs.existsSync(fullTestPath)) {
                            fullPath = fullTestPath;
                            console.log('✓ Found file via top-level folder match:', fullPath);
                            break;
                        }
                    }
                    
                    // Method 2c: Recursively search in subdirectories (limited depth)
                    try {
                        const subdirs = fs.readdirSync(basePath).filter(item => {
                            const itemPath = path.join(basePath, item);
                            return fs.statSync(itemPath).isDirectory();
                        });
                        
                        for (const subdir of subdirs) {
                            if (subdir === topLevelFolder) {
                                const candidatePath = path.join(basePath, filePath);
                                if (fs.existsSync(candidatePath)) {
                                    fullPath = candidatePath;
                                    console.log('✓ Found file in subdirectory:', fullPath);
                                    break;
                                }
                            }
                        }
                        if (fullPath) break;
                    } catch (e) {
                        // Ignore permission errors when scanning directories
                    }
                } catch (err) {
                    // Continue to next base path if this one fails
                    continue;
                }
            }
        }
        
        // Method 3: If still not found, try filename-only search as last resort
        if (!fullPath) {
            console.log('File not found with path resolution, trying filename search...');
            const filename = path.basename(filePath);
            
            // Get a broader set of search directories including external drives
            const searchDirs = [
                app.getPath('home'),
                app.getPath('desktop'),
                app.getPath('downloads'),
                app.getPath('documents'),
                app.getPath('pictures'),
                path.join(app.getPath('home'), 'cmd')
            ];
            
            // Add external drive search
            if (process.platform === 'darwin') {
                try {
                    const volumes = fs.readdirSync('/Volumes');
                    volumes.forEach(vol => searchDirs.push(path.join('/Volumes', vol)));
                } catch (e) {
                    console.log('Could not scan /Volumes:', e.message);
                }
            }
            
            for (const searchDir of searchDirs) {
                try {
                    if (!fs.existsSync(searchDir)) continue;
                    
                    const files = fs.readdirSync(searchDir);
                    if (files.includes(filename)) {
                        const candidatePath = path.join(searchDir, filename);
                        if (fs.existsSync(candidatePath)) {
                            fullPath = candidatePath;
                            console.log('✓ Found file by filename search:', fullPath);
                            break;
                        }
                    }
                } catch (err) {
                    // Directory might not exist or be readable, continue
                    continue;
                }
            }
        }
        
        // Final check
        if (!fullPath || !fs.existsSync(fullPath)) {
            throw new Error(`File not found: ${filePath}\n\nSearched in:\n- Common system directories\n- External drives and mount points\n- Custom directories like ~/cmd/\n\nThe file may have been moved, renamed, or is in a location that requires special permissions.`);
        }
        
        console.log('Final path for deletion:', fullPath);

        // Show confirmation dialog
        const result = await dialog.showMessageBox(mainWindow, {
            type: 'warning',
            buttons: ['Delete', 'Cancel'],
            defaultId: 1,
            title: 'Confirm File Deletion',
            message: `Are you sure you want to delete this file?`,
            detail: `${path.basename(fullPath)}\n\nLocation: ${fullPath}\n\nThis action cannot be undone!`
        });

        if (result.response === 0) { // User clicked "Delete"
            console.log('User confirmed deletion, deleting file:', fullPath);
            fs.unlinkSync(fullPath);
            console.log('File successfully deleted:', fullPath);
            return { success: true, message: 'File deleted successfully', deletedPath: fullPath };
        } else {
            console.log('User cancelled deletion');
            return { success: false, message: 'Deletion cancelled by user' };
        }
    } catch (error) {
        console.error('Delete file error:', error);
        return { success: false, message: error.message };
    }
});

// Handle showing file in finder/explorer
ipcMain.handle('show-in-folder', async (event, filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            shell.showItemInFolder(filePath);
            return { success: true };
        } else {
            throw new Error('File does not exist');
        }
    } catch (error) {
        console.error('Show in folder error:', error);
        return { success: false, message: error.message };
    }
});

// Handle opening external links
ipcMain.handle('open-external', async (event, url) => {
    shell.openExternal(url);
});

// Handle save game to JSON file
ipcMain.handle('save-game', async (event, saveData) => {
    try {
        const userDataPath = app.getPath('userData');
        const savesDir = path.join(userDataPath, 'saves');
        
        // Ensure saves directory exists
        if (!fs.existsSync(savesDir)) {
            fs.mkdirSync(savesDir, { recursive: true });
        }
        
        // Create timestamped save file
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const saveFileName = `2048-save-${timestamp}.json`;
        const saveFilePath = path.join(savesDir, saveFileName);
        
        // Also update the "current" save
        const currentSavePath = path.join(savesDir, '2048-current-save.json');
        
        // Add metadata to save data
        const enrichedSaveData = {
            ...saveData,
            savedAt: new Date().toISOString(),
            version: '2.0',
            platform: 'electron'
        };
        
        // Write both timestamped and current save
        fs.writeFileSync(saveFilePath, JSON.stringify(enrichedSaveData, null, 2));
        fs.writeFileSync(currentSavePath, JSON.stringify(enrichedSaveData, null, 2));
        
        return { 
            success: true, 
            message: 'Game saved successfully',
            savedPath: saveFilePath,
            currentSavePath: currentSavePath
        };
    } catch (error) {
        console.error('Save game error:', error);
        return { success: false, message: error.message };
    }
});

// Handle load game from JSON file
ipcMain.handle('load-game', async (event) => {
    try {
        const userDataPath = app.getPath('userData');
        const currentSavePath = path.join(userDataPath, 'saves', '2048-current-save.json');
        
        if (fs.existsSync(currentSavePath)) {
            const saveData = JSON.parse(fs.readFileSync(currentSavePath, 'utf8'));
            return { success: true, data: saveData };
        } else {
            return { success: false, message: 'No save file found' };
        }
    } catch (error) {
        console.error('Load game error:', error);
        return { success: false, message: error.message };
    }
});

// Handle import save from localStorage (migration from web version)
ipcMain.handle('import-web-save', async (event, webSaveData) => {
    try {
        const userDataPath = app.getPath('userData');
        const savesDir = path.join(userDataPath, 'saves');
        
        // Ensure saves directory exists
        if (!fs.existsSync(savesDir)) {
            fs.mkdirSync(savesDir, { recursive: true });
        }
        
        // Create migration save file
        const migrationSavePath = path.join(savesDir, '2048-web-migration.json');
        const currentSavePath = path.join(savesDir, '2048-current-save.json');
        
        // Add migration metadata
        const migratedSaveData = {
            ...webSaveData,
            migratedAt: new Date().toISOString(),
            migratedFrom: 'web-localStorage',
            version: '2.0',
            platform: 'electron'
        };
        
        // Write migration save
        fs.writeFileSync(migrationSavePath, JSON.stringify(migratedSaveData, null, 2));
        
        // Only overwrite current save if it doesn't exist
        if (!fs.existsSync(currentSavePath)) {
            fs.writeFileSync(currentSavePath, JSON.stringify(migratedSaveData, null, 2));
        }
        
        return { 
            success: true, 
            message: 'Web save imported successfully',
            migrationPath: migrationSavePath
        };
    } catch (error) {
        console.error('Import web save error:', error);
        return { success: false, message: error.message };
    }
});

// Handle getting list of all save files
ipcMain.handle('list-saves', async (event) => {
    try {
        const userDataPath = app.getPath('userData');
        const savesDir = path.join(userDataPath, 'saves');
        
        if (!fs.existsSync(savesDir)) {
            return { success: true, saves: [] };
        }
        
        const files = fs.readdirSync(savesDir)
            .filter(file => file.endsWith('.json'))
            .map(file => {
                const filePath = path.join(savesDir, file);
                const stats = fs.statSync(filePath);
                
                try {
                    const saveData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
                    return {
                        filename: file,
                        path: filePath,
                        modifiedAt: stats.mtime.toISOString(),
                        size: stats.size,
                        score: saveData.gameState?.score || 0,
                        timestamp: saveData.timestamp || saveData.savedAt,
                        version: saveData.version || '1.0'
                    };
                } catch (parseError) {
                    return {
                        filename: file,
                        path: filePath,
                        modifiedAt: stats.mtime.toISOString(),
                        size: stats.size,
                        error: 'Failed to parse save file'
                    };
                }
            })
            .sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
        
        return { success: true, saves: files };
    } catch (error) {
        console.error('List saves error:', error);
        return { success: false, message: error.message };
    }
});

// Handle opening saves directory in finder
ipcMain.handle('open-saves-folder', async (event) => {
    try {
        const userDataPath = app.getPath('userData');
        const savesDir = path.join(userDataPath, 'saves');
        
        // Ensure saves directory exists
        if (!fs.existsSync(savesDir)) {
            fs.mkdirSync(savesDir, { recursive: true });
        }
        
        shell.showItemInFolder(path.join(savesDir, '.'));
        return { success: true };
    } catch (error) {
        console.error('Open saves folder error:', error);
        return { success: false, message: error.message };
    }
});

// Handle loading save from external JSON file
ipcMain.handle('load-save-from-file', async (event) => {
    try {
        const result = await dialog.showOpenDialog(mainWindow, {
            title: 'Import Save File',
            filters: [
                { name: 'JSON Files', extensions: ['json'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            properties: ['openFile']
        });
        
        if (result.canceled || !result.filePaths.length) {
            return { success: false, message: 'No file selected' };
        }
        
        const filePath = result.filePaths[0];
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const saveData = JSON.parse(fileContent);
        
        // Validate save data structure
        if (!saveData.gameState || typeof saveData.gameState.score !== 'number') {
            return { success: false, message: 'Invalid save file format' };
        }
        
        // Optionally save imported file to saves directory
        const userDataPath = app.getPath('userData');
        const savesDir = path.join(userDataPath, 'saves');
        
        // Ensure saves directory exists
        if (!fs.existsSync(savesDir)) {
            fs.mkdirSync(savesDir, { recursive: true });
        }
        
        // Create imported save file with timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const importedFileName = `2048-imported-${timestamp}.json`;
        const importedSavePath = path.join(savesDir, importedFileName);
        
        // Add import metadata
        const importedSaveData = {
            ...saveData,
            importedAt: new Date().toISOString(),
            importedFrom: path.basename(filePath),
            version: saveData.version || '1.0',
            platform: 'electron'
        };
        
        // Write imported save
        fs.writeFileSync(importedSavePath, JSON.stringify(importedSaveData, null, 2));
        
        return { 
            success: true, 
            data: importedSaveData,
            fileName: path.basename(filePath),
            importedPath: importedSavePath
        };
    } catch (error) {
        console.error('Failed to load save from file:', error);
        return { success: false, message: error.message };
    }
});
