/**
 * Block Blast Style Puzzle Game
 * Logic Implementation
 */

class BlockBlast {
    constructor() {
        this.gridSize = 8;
        this.grid = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(0));
        this.cellElements = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(null));
        this.score = 0;
        this.bestScore = parseInt(localStorage.getItem('glowblock-best')) || 0;
        this.candidates = [];
        this.combo = 0;
        this.themes = ['', 'theme-emerald', 'theme-sunset', 'theme-purple'];
        this.currentThemeIndex = 0;
        this.isDragging = false;
        this.draggedElement = null;
        this.draggedShape = null;
        this.draggedColorIndex = 0;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
        this.ticking = false;

        // Shape definitions: [row, col] offsets from a reference point
        this.shapes = [
            // 1x1
            { name: '1x1', points: [[0, 0]], color: 1 },
            // 1x2 2x1
            { name: '1x2', points: [[0, 0], [0, 1]], color: 2 },
            { name: '2x1', points: [[0, 0], [1, 0]], color: 2 },
            // 1x3 3x1
            { name: '1x3', points: [[0, 0], [0, 1], [0, 2]], color: 3 },
            { name: '3x1', points: [[0, 0], [1, 0], [2, 0]], color: 3 },
            // 1x4 4x1
            { name: '1x4', points: [[0, 0], [0, 1], [0, 2], [0, 3]], color: 4 },
            { name: '4x1', points: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 4 },
            // 1x5 5x1 (Long ones)
            { name: '1x5', points: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], color: 7 },
            { name: '5x1', points: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], color: 7 },
            // 2x2 Square
            { name: '2x2', points: [[0, 0], [0, 1], [1, 0], [1, 1]], color: 5 },
            // 3x3 Square
            { name: '3x3', points: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], color: 1 },
            // Small L shapes
            { name: 'L-small-1', points: [[0, 0], [1, 0], [1, 1]], color: 6 },
            { name: 'L-small-2', points: [[0, 1], [1, 1], [1, 0]], color: 6 },
            { name: 'L-small-3', points: [[0, 0], [0, 1], [1, 1]], color: 6 },
            { name: 'L-small-4', points: [[0, 0], [0, 1], [1, 0]], color: 6 },
            // T shape
            { name: 'T', points: [[0, 1], [1, 0], [1, 1], [1, 2]], color: 7 },
            // Standard L
            { name: 'L', points: [[0, 0], [1, 0], [2, 0], [2, 1]], color: 1 },
            { name: 'J', points: [[0, 1], [1, 1], [2, 1], [2, 0]], color: 2 },
            // Z/S
            { name: 'Z', points: [[0, 0], [0, 1], [1, 1], [1, 2]], color: 3 },
            { name: 'S', points: [[0, 1], [0, 2], [1, 0], [1, 1]], color: 4 },
            // Big L (Corner)
            { name: 'L-big-1', points: [[0,0], [1,0], [2,0], [2,1], [2,2]], color: 5 },
            { name: 'L-big-2', points: [[0,2], [1,2], [2,2], [2,1], [2,0]], color: 5 },
            { name: 'L-big-3', points: [[2,0], [1,0], [0,0], [0,1], [0,2]], color: 5 },
            { name: 'L-big-4', points: [[0,0], [0,1], [0,2], [1,2], [2,2]], color: 5 }
        ];

        this.init();
    }

    init() {
        this.renderGrid();
        this.updateStats();
        this.generateCandidates();
        this.setupEventListeners();
    }

    renderGrid() {
        const container = document.getElementById('grid-container');
        container.innerHTML = '';
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                const cell = document.createElement('div');
                cell.className = 'cell empty';
                cell.dataset.r = r;
                cell.dataset.c = c;
                container.appendChild(cell);
                this.cellElements[r][c] = cell; // Cache it
            }
        }
    }

    updateStats() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('best-score').textContent = this.bestScore;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('glowblock-best', this.bestScore);
            document.getElementById('best-score').textContent = this.bestScore;
        }
    }

    generateCandidates() {
        const slots = [
            document.getElementById('candidate-1'),
            document.getElementById('candidate-2'),
            document.getElementById('candidate-3')
        ];
        
        this.candidates = [];
        slots.forEach((slot, index) => {
            const shape = this.shapes[Math.floor(Math.random() * this.shapes.length)];
            this.candidates.push({ shape, used: false, index });
            this.renderCandidate(slot, shape, index);
        });

        // Check if game over immediately after new candidates
        if (this.checkGameOver()) {
            this.showGameOver();
        }
    }

    renderCandidate(slot, shape, index) {
        slot.innerHTML = '';
        slot.classList.remove('used');
        
        const preview = document.createElement('div');
        preview.className = 'block-preview';
        
        // Determine preview grid size
        let maxR = 0, maxC = 0;
        shape.points.forEach(([r, c]) => {
            maxR = Math.max(maxR, r);
            maxC = Math.max(maxC, c);
        });

        const blockGrid = document.createElement('div');
        blockGrid.className = 'block-grid';
        blockGrid.style.gridTemplateRows = `repeat(${maxR + 1}, 1fr)`;
        blockGrid.style.gridTemplateColumns = `repeat(${maxC + 1}, 1fr)`;
        
        // Fill a temporary local grid for rendering the preview
        const localGrid = Array(maxR + 1).fill().map(() => Array(maxC + 1).fill(0));
        shape.points.forEach(([r, c]) => {
            localGrid[r][c] = shape.color;
        });

        for (let r = 0; r <= maxR; r++) {
            for (let c = 0; c <= maxC; c++) {
                const cell = document.createElement('div');
                cell.className = 'block-cell';
                if (localGrid[r][c]) {
                    cell.style.backgroundColor = `var(--color-${shape.color})`;
                } else {
                    cell.style.opacity = '0';
                }
                blockGrid.appendChild(cell);
            }
        }

        preview.appendChild(blockGrid);
        slot.appendChild(preview);
        
        // Store shape info for dragging
        slot.dataset.candidateIndex = index;
    }

    setupEventListeners() {
        const slots = document.querySelectorAll('.candidate-slot');
        
        const onStart = (e) => {
            if (this.isDragging) return;
            const slot = e.currentTarget;
            const index = parseInt(slot.dataset.candidateIndex);
            const candidate = this.candidates[index];
            
            if (candidate.used) return;

            const clientX = e.type === 'mousedown' ? e.clientX : e.touches[0].clientX;
            const clientY = e.type === 'mousedown' ? e.clientY : e.touches[0].clientY;

            this.startDrag(candidate, slot, clientX, clientY);
        };

        slots.forEach(slot => {
            slot.addEventListener('mousedown', onStart);
            slot.addEventListener('touchstart', onStart, { passive: false });
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
            this.requestTick();
        });

        window.addEventListener('touchmove', (e) => {
            if (!this.isDragging) return;
            e.preventDefault();
            this.mouseX = e.touches[0].clientX;
            this.mouseY = e.touches[0].clientY;
            this.requestTick();
        }, { passive: false });

        window.addEventListener('mouseup', () => this.endDrag());
        window.addEventListener('touchend', () => this.endDrag());

        document.getElementById('restart-button').addEventListener('click', () => this.restart());
        document.getElementById('reset-button').addEventListener('click', () => this.restart());
    }

    requestTick() {
        if (!this.ticking) {
            requestAnimationFrame(() => {
                this.handleDrag(this.mouseX, this.mouseY);
                this.ticking = false;
            });
            this.ticking = true;
        }
    }

    startDrag(candidate, slot, x, y) {
        this.isDragging = true;
        this.draggedCandidate = candidate;
        
        // Measure grid cell size to match dragging block size
        const firstCell = document.querySelector('.cell');
        const cellSize = firstCell.offsetWidth;
        const gridContainer = document.getElementById('grid-container');
        const gridGap = parseFloat(getComputedStyle(gridContainer).gap);
        
        // Create a visual clone for dragging
        const clone = slot.querySelector('.block-preview').cloneNode(true);
        clone.classList.add('dragging');
        
        // Resize cells in clone to match grid cells
        const blockGrid = clone.querySelector('.block-grid');
        blockGrid.style.gap = `${gridGap}px`;
        const blockCells = clone.querySelectorAll('.block-cell');
        blockCells.forEach(cell => {
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
        });

        // Set initial position and scale
        // transform: scale(1) instead of 0.9 to match grid exactly
        clone.style.transform = 'translate(-50%, -110%) scale(1)';
        document.body.appendChild(clone);
        this.draggedElement = clone;

        // Position it at start
        this.draggedElement.style.left = `${x}px`;
        this.draggedElement.style.top = `${y}px`;

        slot.style.opacity = '0.3';
    }

    handleDrag(x, y) {
        if (!this.isDragging) return;

        this.draggedElement.style.left = `${x}px`;
        this.draggedElement.style.top = `${y}px`;

        // Preview placement on grid
        this.clearPreviews();
        
        // Calculate offset based on the move
        // The block is translated by -50% horizontally and -110% vertically
        const firstCell = this.cellElements[0][0];
        const cellSize = firstCell.offsetWidth;
        
        // Find the top-left corner of the dragging block grid
        const rect = this.draggedElement.getBoundingClientRect();
        const targetX = rect.left + cellSize / 2;
        const targetY = rect.top + cellSize / 2;
        
        const cellInfo = this.getCellAt(targetX, targetY);
        if (cellInfo) {
            const { r, c } = cellInfo;
            if (this.canPlace(this.draggedCandidate.shape, r, c)) {
                this.showPlacementPreview(this.draggedCandidate.shape, r, c, true);
            } else {
                this.showPlacementPreview(this.draggedCandidate.shape, r, c, false);
            }
        }
    }

    endDrag() {
        if (!this.isDragging) return;

        const firstCell = this.cellElements[0][0];
        const cellSize = firstCell.offsetWidth;
        const rect = this.draggedElement.getBoundingClientRect();
        const targetX = rect.left + cellSize / 2;
        const targetY = rect.top + cellSize / 2;

        const cellInfo = this.getCellAt(targetX, targetY);
        let success = false;

        if (cellInfo) {
            const { r, c } = cellInfo;
            if (this.canPlace(this.draggedCandidate.shape, r, c)) {
                this.placeBlock(this.draggedCandidate, r, c);
                success = true;
            }
        }

        // Cleanup
        this.isDragging = false;
        if (this.draggedElement) this.draggedElement.remove();
        this.clearPreviews();

        const slot = document.querySelectorAll('.candidate-slot')[this.draggedCandidate.index];
        if (success) {
            slot.innerHTML = '';
            slot.classList.add('used');
            this.draggedCandidate.used = true;
            
            // Check if all candidates used
            if (this.candidates.every(c => c.used)) {
                this.generateCandidates();
            } else if (this.checkGameOver()) {
                this.showGameOver();
            }
        } else {
            slot.style.opacity = '1';
        }
        
        this.draggedCandidate = null;
    }

    getCellAt(x, y) {
        const gridContainer = document.getElementById('grid-container');
        const rect = gridContainer.getBoundingClientRect();
        
        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
            return null;
        }

        const cellSizeWithGap = rect.width / this.gridSize;
        const col = Math.floor((x - rect.left) / cellSizeWithGap);
        const row = Math.floor((y - rect.top) / cellSizeWithGap);

        if (row >= 0 && row < this.gridSize && col >= 0 && col < this.gridSize) {
            return { r: row, c: col };
        }
        return null;
    }

    canPlace(shape, startR, startC) {
        return shape.points.every(([dr, dc]) => {
            const r = startR + dr;
            const c = startC + dc;
            return r >= 0 && r < this.gridSize && 
                   c >= 0 && c < this.gridSize && 
                   this.grid[r][c] === 0;
        });
    }

    placeBlock(candidate, startR, startC) {
        const shape = candidate.shape;
        shape.points.forEach(([dr, dc]) => {
            const r = startR + dr;
            const c = startC + dc;
            this.grid[r][c] = shape.color;
            
            const cell = this.cellElements[r][c];
            cell.classList.remove('empty');
            cell.classList.add('filled', 'dropped');
            cell.style.backgroundColor = `var(--color-${shape.color})`;
        });

        this.score += shape.points.length;
        const linesBefore = this.score;
        this.checkLines();
        
        // If score didn't increase significantly (no lines cleared), reset combo
        if (this.score === linesBefore) {
            this.combo = 0;
        }
        
        this.updateStats();
    }

    showPlacementPreview(shape, startR, startC, isValid) {
        shape.points.forEach(([dr, dc]) => {
            const r = startR + dr;
            const c = startC + dc;
            if (r >= 0 && r < this.gridSize && c >= 0 && c < this.gridSize) {
                const cell = this.cellElements[r][c];
                if (isValid) {
                    cell.classList.add('will-fill');
                    cell.style.borderColor = `var(--color-${shape.color})`;
                } else {
                    cell.classList.add('invalid-pos');
                }
            }
        });
    }

    clearPreviews() {
        for (let r = 0; r < this.gridSize; r++) {
            for (let c = 0; c < this.gridSize; c++) {
                const cell = this.cellElements[r][c];
                cell.classList.remove('will-fill', 'invalid-pos');
                cell.style.borderColor = '';
            }
        }
    }

    checkLines() {
        let fullRows = [];
        let fullCols = [];

        // Check rows
        for (let r = 0; r < this.gridSize; r++) {
            if (this.grid[r].every(cell => cell !== 0)) {
                fullRows.push(r);
            }
        }

        // Check columns
        for (let c = 0; c < this.gridSize; c++) {
            let column = [];
            for (let r = 0; r < this.gridSize; r++) {
                column.push(this.grid[r][c]);
            }
            if (column.every(cell => cell !== 0)) {
                fullCols.push(c);
            }
        }

        if (fullRows.length > 0 || fullCols.length > 0) {
            this.clearLines(fullRows, fullCols);
        }
    }

    clearLines(rows, cols) {
        const cellsToClear = new Set();
        this.combo++;

        rows.forEach(r => {
            for (let c = 0; c < this.gridSize; c++) {
                cellsToClear.add(`${r},${c}`);
            }
        });

        cols.forEach(c => {
            for (let r = 0; r < this.gridSize; r++) {
                cellsToClear.add(`${r},${c}`);
            }
        });

        cellsToClear.forEach(pos => {
            const [r, c] = pos.split(',').map(Number);
            this.grid[r][c] = 0;
            const cell = this.cellElements[r][c];
            
            cell.classList.add('clearing');
            setTimeout(() => {
                cell.classList.remove('filled', 'clearing', 'dropped');
                cell.classList.add('empty');
                cell.style.backgroundColor = '';
            }, 400);
        });

        // Scoring: 10 points per row/col + combo bonus
        const totalLines = rows.length + cols.length;
        this.score += totalLines * 100 * this.combo;
        
        this.showComboFeedback(totalLines, this.combo);
        
        // Check for full clear
        if (this.grid.every(row => row.every(cell => cell === 0))) {
            this.nextTheme();
            this.score += 1000; // Bonus for full clear
            this.showFullClearFeedback();
        }
    }

    nextTheme() {
        document.body.classList.remove(...this.themes.filter(t => t !== ''));
        this.currentThemeIndex = (this.currentThemeIndex + 1) % this.themes.length;
        if (this.themes[this.currentThemeIndex]) {
            document.body.classList.add(this.themes[this.currentThemeIndex]);
        }
    }

    showFullClearFeedback() {
        const feedback = document.createElement('div');
        feedback.className = 'combo-feedback full-clear';
        feedback.innerHTML = `<span>PERFECT!!</span><br>FULL CLEAR +1000`;
        document.body.appendChild(feedback);
        setTimeout(() => feedback.remove(), 1500);
    }

    showComboFeedback(lines, combo) {
        const feedback = document.createElement('div');
        feedback.className = 'combo-feedback';
        feedback.innerHTML = `<span>${lines} LINES</span><br>COMBO x${combo}`;
        document.body.appendChild(feedback);
        
        setTimeout(() => feedback.remove(), 1000);
    }

    checkGameOver() {
        // Game is over if NONE of the remaining candidates can be placed ANYWHERE
        const activeCandidates = this.candidates.filter(c => !c.used);
        
        for (const candidate of activeCandidates) {
            for (let r = 0; r < this.gridSize; r++) {
                for (let c = 0; c < this.gridSize; c++) {
                    if (this.canPlace(candidate.shape, r, c)) {
                        return false; // Found a spot!
                    }
                }
            }
        }
        return true; // No candidate fits anywhere
    }

    showGameOver() {
        const modal = document.getElementById('game-over-modal');
        document.getElementById('final-score-value').textContent = this.score;
        modal.classList.remove('hidden');
    }

    restart() {
        this.grid = Array(this.gridSize).fill().map(() => Array(this.gridSize).fill(0));
        this.score = 0;
        this.renderGrid();
        this.updateStats();
        this.generateCandidates();
        document.getElementById('game-over-modal').classList.add('hidden');
    }
}

// Start game
window.addEventListener('DOMContentLoaded', () => {
    new BlockBlast();
});
