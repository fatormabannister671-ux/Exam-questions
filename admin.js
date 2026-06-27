(function() {
    const STORAGE_KEY = 'examResults';
    const ADMIN_PASSWORD = 'admin123'; // Must match the password in script.js

    // DOM elements
    const loginOverlay = document.getElementById('adminLoginOverlay');
    const adminContent = document.getElementById('adminContent');
    const adminPasswordInput = document.getElementById('adminPasswordInput');
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const loginError = document.getElementById('loginError');
    const logoutBtn = document.getElementById('logoutBtn');
    const totalStudentsEl = document.getElementById('totalStudents');
    const avgScoreEl = document.getElementById('avgScore');
    const passRateEl = document.getElementById('passRate');
    const highestScoreEl = document.getElementById('highestScore');
    const tableContainer = document.getElementById('resultsTableContainer');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const exportBtn = document.getElementById('exportBtn');

    // ----- Check if already logged in (session) -----
    function isLoggedIn() {
        return sessionStorage.getItem('adminLoggedIn') === 'true';
    }

    // ----- Login function -----
    function login() {
        const password = adminPasswordInput.value;
        if (password === ADMIN_PASSWORD) {
            sessionStorage.setItem('adminLoggedIn', 'true');
            loginOverlay.style.display = 'none';
            adminContent.style.display = 'block';
            renderDashboard();
            adminPasswordInput.value = '';
            loginError.style.display = 'none';
        } else {
            loginError.style.display = 'block';
            adminPasswordInput.value = '';
            adminPasswordInput.focus();
        }
    }

    // ----- Logout function -----
    function logout() {
        sessionStorage.removeItem('adminLoggedIn');
        loginOverlay.style.display = 'flex';
        adminContent.style.display = 'none';
        adminPasswordInput.value = '';
        loginError.style.display = 'none';
        // Redirect to index
        window.location.href = 'index.html';
    }

    // ----- Get results from storage -----
    function getResults() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch {
            return [];
        }
    }

    // ----- Render dashboard -----
    function renderDashboard() {
        const results = getResults();
        
        if (results.length === 0) {
            tableContainer.innerHTML = `
                <div class="empty-state">
                    <p style="font-size:3rem; margin-bottom:1rem;">📭</p>
                    <p>No exam results yet.</p>
                    <p style="font-size:0.9rem; margin-top:0.5rem;">Students need to take the exam first.</p>
                </div>
            `;
            totalStudentsEl.textContent = '0';
            avgScoreEl.textContent = '0%';
            passRateEl.textContent = '0%';
            highestScoreEl.textContent = '0%';
            return;
        }

        // Calculate stats
        const totalStudents = results.length;
        const totalPercentage = results.reduce((sum, r) => sum + r.percentage, 0);
        const avgPercentage = Math.round(totalPercentage / totalStudents);
        const passedCount = results.filter(r => r.passed).length;
        const passRate = Math.round((passedCount / totalStudents) * 100);
        const highest = Math.max(...results.map(r => r.percentage));

        // Update stats
        totalStudentsEl.textContent = totalStudents;
        avgScoreEl.textContent = `${avgPercentage}%`;
        passRateEl.textContent = `${passRate}%`;
        highestScoreEl.textContent = `${highest}%`;

        // Build table
        let tableHtml = `
            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Student Name</th>
                        <th>Student ID</th>
                        <th>Score</th>
                        <th>Percentage</th>
                        <th>Status</th>
                        <th>Question Order</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
        `;

        results.forEach((result, index) => {
            const date = new Date(result.timestamp);
            const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
            const statusClass = result.passed ? 'status-pass' : 'status-fail';
            const statusText = result.passed ? '✅ Pass' : '❌ Fail';
            const orderDisplay = result.questionOrder || 'N/A';
            
            tableHtml += `
                <tr>
                    <td>${index + 1}</td>
                    <td><strong>${result.name}</strong></td>
                    <td>${result.studentId}</td>
                    <td>${result.score}/${result.total}</td>
                    <td>${result.percentage}%</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td style="font-size:0.8rem; color:#6c8a9c;">${orderDisplay}</td>
                    <td style="font-size:0.85rem; color:#6c8a9c;">${formattedDate}</td>
                </tr>
            `;
        });

        tableHtml += `</tbody></table>`;
        tableContainer.innerHTML = tableHtml;
    }

    // ----- Clear all results -----
    function clearAllResults() {
        if (!confirm('⚠️ Are you sure you want to delete ALL exam results? This cannot be undone.')) {
            return;
        }
        if (!confirm('🔴 Really delete all results?')) {
            return;
        }
        localStorage.removeItem(STORAGE_KEY);
        renderDashboard();
        alert('✅ All results have been cleared.');
    }

    // ----- Export to CSV -----
    function exportCSV() {
        const results = getResults();
        if (results.length === 0) {
            alert('No results to export.');
            return;
        }

        let csv = 'Student Name,Student ID,Score,Total,Percentage,Status,Question Order,Date\n';
        
        results.forEach(result => {
            const date = new Date(result.timestamp);
            const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
            const status = result.passed ? 'Pass' : 'Fail';
            const orderDisplay = result.questionOrder || 'N/A';
            csv += `"${result.name}","${result.studentId}",${result.score},${result.total},${result.percentage}%,${status},"${orderDisplay}","${formattedDate}"\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `exam_results_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    }

    // ----- Event listeners -----
    adminLoginBtn.addEventListener('click', login);
    adminPasswordInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') login();
    });
    logoutBtn.addEventListener('click', logout);
    clearAllBtn.addEventListener('click', clearAllResults);
    exportBtn.addEventListener('click', exportCSV);

    // ----- Check login status on load -----
    if (isLoggedIn()) {
        loginOverlay.style.display = 'none';
        adminContent.style.display = 'block';
        renderDashboard();
    } else {
        loginOverlay.style.display = 'flex';
        adminContent.style.display = 'none';
        adminPasswordInput.focus();
    }

    // Auto-refresh every 30 seconds if logged in
    setInterval(function() {
        if (isLoggedIn()) {
            renderDashboard();
        }
    }, 30000);
})();