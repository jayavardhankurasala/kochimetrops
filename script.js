document.addEventListener('DOMContentLoaded', () => {

    // ===== STATE & MOCK DATA =====
    let trainsetData = [];
    const auditLogData = [];
    const FLEET_SIZE = 25;
    const ACTIVE_REQUIREMENT = 18;

    const createInitialData = () => {
        trainsetData = [];
        for (let i = 1; i <= FLEET_SIZE; i++) {
            const rakeId = 100 + i;
            trainsetData.push({
                id: `Rake ${rakeId}`,
                status: 'Pending',
                score: Math.floor(Math.random() * 40) + 30,
                keyConstraint: 'Awaiting optimization',
                bay: `Bay ${i}`,
                stablingSlot: `S-${i}`,
                mileage: Math.floor(Math.random() * 50000),
                brandingHours: Math.floor(Math.random() * 100),
                fitnessCert: new Date(2025, 9 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 28) + 1),
                cleaningDate: new Date(2025, 8, Math.floor(Math.random() * 28) + 1),
                jobCards: Math.random() > 0.8 ? 'Open' : 'Closed',
            });
        }
    };

    // ===== DOM ELEMENTS =====
    const loginPage = document.getElementById('login-page');
    const dashboardPage = document.getElementById('dashboard-page');
    const loginForm = document.getElementById('login-form');
    const trainsetGrid = document.getElementById('trainset-grid');
    const depotGrid = document.getElementById('depot-grid');
    const auditLog = document.getElementById('audit-log');
    const runOptimizationBtn = document.getElementById('run-optimization-btn');
    const finalizePlanBtn = document.getElementById('finalize-plan-btn');
    const planningDateInput = document.getElementById('planning-date');
    const currentDatetimeEl = document.getElementById('current-datetime');
    const filterButtons = document.querySelectorAll('.filter-btn');

    // Modals
    const modalOverlay = document.getElementById('modal-overlay');
    const detailModal = document.getElementById('trainset-detail-modal');
    const optimizationModal = document.getElementById('optimization-results-modal');
    
    // ===== UTILITY FUNCTIONS =====
    const getStatusColor = (score) => {
        if (score >= 75) return 'var(--accent-green)';
        if (score >= 40) return 'var(--accent-yellow)';
        return 'var(--accent-red)';
    };

    const formatDate = (date) => date.toISOString().split('T')[0];
    
    const logAudit = (message, user = 'KMRL001') => {
        const timestamp = new Date().toLocaleString();
        auditLogData.unshift({ message, user, timestamp });
        renderAuditLog();
    };

    // ===== RENDER FUNCTIONS =====
    const renderTrainsetCards = () => {
        trainsetGrid.innerHTML = '';
        trainsetData.sort((a,b) => b.score - a.score).forEach(train => {
            const card = document.createElement('div');
            card.className = `trainset-card status-${train.status}`;
            card.dataset.id = train.id;

            card.innerHTML = `
                <div class="card-header">
                    <h3>${train.id}</h3>
                    <span class="card-status status-${train.status}">${train.status}</span>
                </div>
                <div class="readiness-score" style="color: ${getStatusColor(train.score)}">${train.score}</div>
                <div class="card-body">
                    <p><strong>Key Constraint:</strong> ${train.keyConstraint}</p>
                    <p><strong>Next Turn-Out Bay:</strong> ${train.bay}</p>
                </div>
                <div class="card-footer">
                    <button class="btn btn-secondary view-details-btn">View Details</button>
                </div>
            `;
            trainsetGrid.appendChild(card);
        });
    };

    const renderDepotLayout = () => {
        depotGrid.innerHTML = '';
        const occupiedBays = trainsetData.map(t => t.bay);
        for(let i=1; i<= FLEET_SIZE; i++) {
            const bay = document.createElement('div');
            bay.className = 'depot-bay';
            const train = trainsetData.find(t => t.bay === `Bay ${i}`);
            if (train) {
                bay.classList.add(`status-${train.status}`);
                bay.textContent = train.id.split(' ')[1];
            } else {
                bay.classList.add('status-Empty');
            }
            depotGrid.appendChild(bay);
        }
    }
    
    const renderAuditLog = () => {
        auditLog.innerHTML = auditLogData.map(entry => `
            <div class="audit-log-entry">
                <p>${entry.message}</p>
                <span>${entry.user} - ${entry.timestamp}</span>
            </div>
        `).join('');
    };

    const updateMetrics = () => {
        const ready = trainsetData.filter(t => t.status === 'Ready').length;
        const pending = trainsetData.filter(t => t.status === 'Pending').length;
        const maintenance = trainsetData.filter(t => t.status === 'Maintenance').length;
        document.querySelector('#metric-ready p').textContent = ready;
        document.querySelector('#metric-pending p').textContent = pending;
        document.querySelector('#metric-maintenance p').textContent = maintenance;
    };

    // ===== MODAL HANDLING =====
    const openModal = (modal) => {
        modalOverlay.classList.add('active');
        modal.classList.add('active');
    };

    const closeModal = (modal) => {
        modalOverlay.classList.remove('active');
        modal.classList.remove('active');
    };

    const populateDetailModal = (train) => {
        document.getElementById('modal-title').textContent = `${train.id} - Detail & Override`;
        
        // Checklist
        const fitnessEl = document.getElementById('check-fitness');
        const fitnessValid = new Date() < train.fitnessCert;
        fitnessEl.className = fitnessValid ? 'valid' : 'invalid';
        fitnessEl.querySelector('span').textContent = `Fitness Certificate (Expires: ${formatDate(train.fitnessCert)})`;
        
        const mileageEl = document.getElementById('check-mileage');
        mileageEl.className = train.mileage < 45000 ? 'valid' : 'warning';
        mileageEl.querySelector('span').textContent = `Mileage Status (${train.mileage.toLocaleString()} km)`;

        const jobCardsEl = document.getElementById('check-jobcards');
        jobCardsEl.className = train.jobCards === 'Closed' ? 'valid' : 'invalid';
        jobCardsEl.querySelector('span').textContent = `Job Cards (${train.jobCards})`;

        // Other checks (dummy logic)
        document.getElementById('check-branding').className = 'valid';
        document.getElementById('check-cleaning').className = 'valid';
        document.getElementById('check-stabling').className = 'valid';

        // Decision
        document.getElementById('decision-score').textContent = train.score;
        document.getElementById('decision-score').style.color = getStatusColor(train.score);
        document.getElementById('decision-text').textContent = train.keyConstraint;

        // Override & Details
        document.getElementById('override-status').value = train.status;
        document.getElementById('override-reason').value = '';
        document.getElementById('detail-mileage').textContent = `${train.mileage.toLocaleString()} km`;
        document.getElementById('detail-branding').textContent = `${train.brandingHours} hrs`;
        document.getElementById('detail-stabling').textContent = train.stablingSlot;
        document.getElementById('detail-bay').textContent = train.bay;
        
        detailModal.dataset.editingId = train.id; // Store ID for override action
        openModal(detailModal);
    };

    // ===== CORE LOGIC =====
    const runOptimization = () => {
        logAudit('Optimization algorithm started.');
        const recommendations = [];
        
        trainsetData.forEach(train => {
            let score = 100;
            let constraints = [];

            // Critical failures
            if (new Date() > train.fitnessCert) {
                score -= 60;
                constraints.push('Fitness certificate expired.');
            }
            if (train.jobCards === 'Open') {
                score -= 50;
                constraints.push('Open job cards require completion.');
            }

            // Warnings
            if (train.mileage > 45000) {
                score -= 20;
                constraints.push('High mileage; consider staggering.');
            }
            if(train.brandingHours < 20) {
                 score -= 15;
                constraints.push('Branding work due soon.');
            }
            
            score = Math.max(0, score); // Ensure score doesn't go below 0
            train.score = score;
            
            if (score < 40) {
                train.status = 'Maintenance';
            } else if (score < 75) {
                train.status = 'Pending';
            } else {
                train.status = 'Ready';
            }
            train.keyConstraint = constraints.length > 0 ? constraints.join(' ') : 'All systems ready for service.';
        });

        const readyCount = trainsetData.filter(t => t.status === 'Ready').length;
        if(readyCount < ACTIVE_REQUIREMENT) {
            recommendations.push(`⚠️ Shortfall of ${ACTIVE_REQUIREMENT - readyCount} trainsets for service requirement.`);
        }
        if(trainsetData.filter(t => new Date() > t.fitnessCert).length > 5) {
            recommendations.push(`❌ Critical: ${trainsetData.filter(t => new Date() > t.fitnessCert).length} trainsets need fitness certificate renewal.`);
        }

        finalizePlanBtn.style.display = 'inline-block';
        logAudit('Optimization algorithm completed.');
        renderAll();
        
        // Show results modal
        document.getElementById('opt-ready').textContent = trainsetData.filter(t => t.status === 'Ready').length;
        document.getElementById('opt-pending').textContent = trainsetData.filter(t => t.status === 'Pending').length;
        document.getElementById('opt-maintenance').textContent = trainsetData.filter(t => t.status === 'Maintenance').length;
        document.getElementById('recommendations-list').innerHTML = recommendations.map(r => `<li>${r}</li>`).join('');
        openModal(optimizationModal);
    };
    
    const exportToCSV = () => {
        const headers = ['ID', 'Status', 'Score', 'Key_Constraint', 'Bay', 'Mileage', 'Fitness_Expiry'];
        const rows = trainsetData.map(t => [t.id, t.status, t.score, `"${t.keyConstraint}"`, t.bay, t.mileage, formatDate(t.fitnessCert)]);
        
        let csvContent = "data:text/csv;charset=utf-8," 
            + [headers.join(','), ...rows.map(e => e.join(','))].join("\n");
            
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `TIPS_Plan_${formatDate(new Date())}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        logAudit('Plan exported to CSV.');
    };

    const renderAll = () => {
        renderTrainsetCards();
        renderDepotLayout();
        updateMetrics();
    };

    // ===== EVENT LISTENERS =====
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        logAudit('User logged in successfully.');
        loginPage.classList.remove('active');
        dashboardPage.classList.add('active');
    });

    runOptimizationBtn.addEventListener('click', () => {
        runOptimizationBtn.textContent = 'Recalculating...';
        runOptimizationBtn.disabled = true;
        setTimeout(() => {
            runOptimization();
            runOptimizationBtn.textContent = 'Run Optimization Algorithm';
            runOptimizationBtn.disabled = false;
        }, 1500); // Simulate processing time
    });

    trainsetGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.view-details-btn');
        if (btn) {
            const card = e.target.closest('.trainset-card');
            const trainId = card.dataset.id;
            const train = trainsetData.find(t => t.id === trainId);
            if (train) {
                populateDetailModal(train);
            }
        }
    });
    
    document.getElementById('apply-override-btn').addEventListener('click', () => {
        const trainId = detailModal.dataset.editingId;
        const reason = document.getElementById('override-reason').value;
        if (!reason) {
            alert('An override reason is mandatory.');
            return;
        }
        const newStatus = document.getElementById('override-status').value;
        const train = trainsetData.find(t => t.id === trainId);
        
        train.status = newStatus;
        train.keyConstraint = `MANUAL OVERRIDE: ${reason}`;
        if(newStatus === 'Ready') train.score = 85;
        if(newStatus === 'Pending') train.score = 60;
        if(newStatus === 'Maintenance') train.score = 20;

        logAudit(`Override applied to ${trainId}. New status: ${newStatus}. Reason: ${reason}`);
        renderAll();
        closeModal(detailModal);
    });
    
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            const filter = button.dataset.filter;
            
            document.querySelectorAll('.trainset-card').forEach(card => {
                if (filter === 'All' || card.classList.contains(`status-${filter}`)) {
                    card.classList.remove('hidden');
                } else {
                    card.classList.add('hidden');
                }
            });
        });
    });

    document.getElementById('export-csv-btn').addEventListener('click', exportToCSV);

    // Close modal listeners
    [modalOverlay, document.getElementById('close-detail-modal'), document.getElementById('close-optimization-modal')].forEach(el => {
        el.addEventListener('click', () => {
            closeModal(detailModal);
            closeModal(optimizationModal);
        });
    });

    // ===== INITIALIZATION =====
    const init = () => {
        // Set planning date to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        planningDateInput.value = formatDate(tomorrow);
        
        // Update clock every second
        setInterval(() => {
            currentDatetimeEl.textContent = new Date().toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'medium' });
        }, 1000);

        createInitialData();
        renderAll();
        logAudit('System Initialized.');
    };

    init();
});

