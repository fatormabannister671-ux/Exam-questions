(function() {
    // ----- Exam data (master copy) -----
    const MASTER_QUESTIONS = [
        {
            id: 1,
            text: "What is the capital of France?",
            options: ["Berlin", "Madrid", "Paris", "Rome"],
            correct: 2
        },
        {
            id: 2,
            text: "Which planet is known as the Red Planet?",
            options: ["Venus", "Mars", "Jupiter", "Saturn"],
            correct: 1
        },
        {
            id: 3,
            text: "What is the chemical symbol for water?",
            options: ["H2O", "CO2", "NaCl", "O2"],
            correct: 0
        },
        {
            id: 4,
            text: "Who painted the Mona Lisa?",
            options: ["Michelangelo", "Leonardo da Vinci", "Raphael", "Donatello"],
            correct: 1
        },
        {
            id: 5,
            text: "What is the largest ocean on Earth?",
            options: ["Atlantic", "Indian", "Arctic", "Pacific"],
            correct: 3
        },
        {
            id: 6,
            text: "Which year did World War II end?",
            options: ["1944", "1945", "1946", "1947"],
            correct: 1
        }
    ];

    const PASS_THRESHOLD = 0.6;
    const STORAGE_KEY = 'examResults';
    const ADMIN_PASSWORD = 'admin123'; // Change this to your desired password

    // DOM elements
    const studentSection = document.getElementById('studentSection');
    const examContent = document.getElementById('examContent');
    const studentNameInput = document.getElementById('studentNameInput');
    const studentIdInput = document.getElementById('studentIdInput');
    const startExamBtn = document.getElementById('startExamBtn');
    const nameError = document.getElementById('nameError');
    const displayName = document.getElementById('displayName');
    const displayId = document.getElementById('displayId');
    const container = document.getElementById('questionsContainer');
    const submitBtn = document.getElementById('submitBtn');
    const resetBtn = document.getElementById('resetBtn');
    const resultPanel = document.getElementById('resultPanel');
    const resultBadge = document.getElementById('resultBadge');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const feedbackMessage = document.getElementById('feedbackMessage');
    const reviewNote = document.getElementById('reviewNote');
    const answeredCounter = document.getElementById('answeredCounter');

    let studentName = '';
    let studentId = '';
    let examSubmitted = false;
    let currentQuestions = [];

    // ----- Shuffle function (Fisher-Yates) -----
    function shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    // ----- Generate student-specific question set -----
    function getStudentQuestions(studentId) {
        const seed = studentId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        
        const shuffled = [...MASTER_QUESTIONS];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = (seed + i * 31) % (i + 1);
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        
        return shuffled.map((q, qIndex) => {
            const optionSeed = seed + qIndex * 7;
            const optionsWithIndex = q.options.map((opt, idx) => ({
                text: opt,
                originalIndex: idx
            }));
            
            for (let i = optionsWithIndex.length - 1; i > 0; i--) {
                const j = (optionSeed + i * 13) % (i + 1);
                [optionsWithIndex[i], optionsWithIndex[j]] = [optionsWithIndex[j], optionsWithIndex[i]];
            }
            
            const correctOption = optionsWithIndex.find(
                opt => opt.originalIndex === q.correct
            );
            const newCorrectIndex = optionsWithIndex.indexOf(correctOption);
            
            return {
                ...q,
                options: optionsWithIndex.map(opt => opt.text),
                correct: newCorrectIndex
            };
        });
    }

    // ----- Storage functions -----
    function getResults() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch {
            return [];
        }
    }

    function saveResult(result) {
        const results = getResults();
        results.push({
            name: studentName,
            studentId: studentId,
            score: result.correctCount,
            total: result.total,
            percentage: Math.round(result.score * 100),
            passed: result.passed,
            timestamp: new Date().toISOString(),
            questionOrder: currentQuestions.map(q => q.id).join(',')
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
    }

    // ----- Start exam -----
    function startExam() {
        const name = studentNameInput.value.trim();
        const id = studentIdInput.value.trim();
        
        if (!name || !id) {
            nameError.classList.remove('hidden');
            nameError.textContent = '⚠️ Please enter both name and student ID.';
            if (!name) studentNameInput.focus();
            else studentIdInput.focus();
            return;
        }

        const results = getResults();
        const existing = results.find(r => r.studentId === id);
        if (existing) {
            if (!confirm(`⚠️ Student "${name}" (ID: ${id}) has already taken this exam.\n\nScore: ${existing.score}/${existing.total} (${existing.percentage}%)\nResult: ${existing.passed ? '✅ PASS' : '❌ FAIL'}\n\nDo you want to retake the exam?`)) {
                return;
            }
        }

        nameError.classList.add('hidden');
        studentName = name;
        studentId = id;
        displayName.textContent = studentName;
        displayId.textContent = studentId;
        
        currentQuestions = getStudentQuestions(studentId);
        
        studentSection.classList.add('hidden');
        examContent.classList.remove('hidden');
        renderQuestions();
        updateAnsweredCounter();
        hideResult();
        examSubmitted = false;
    }

    // ----- Render questions -----
    function renderQuestions() {
        let html = '';
        currentQuestions.forEach((q, index) => {
            const qNumber = index + 1;
            html += `<div class="question-item" data-qid="${q.id}">`;
            html += `<div class="q-text"><span class="q-number">Q${qNumber}</span> ${q.text}</div>`;
            html += `<div class="options">`;

            q.options.forEach((opt, optIndex) => {
                const radioId = `q${q.id}_opt${optIndex}`;
                html += `
                    <label for="${radioId}">
                        <input type="radio" name="question_${q.id}" id="${radioId}" value="${optIndex}">
                        ${opt}
                    </label>
                `;
            });

            html += `</div></div>`;
        });
        container.innerHTML = html;

        document.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.addEventListener('change', updateAnsweredCounter);
        });
    }

    // ----- Count answered questions -----
    function updateAnsweredCounter() {
        const total = currentQuestions.length;
        const checked = document.querySelectorAll('input[type="radio"]:checked');
        const answeredSet = new Set();
        checked.forEach(r => {
            const name = r.name;
            if (name) answeredSet.add(name);
        });
        const answeredCount = answeredSet.size;
        answeredCounter.textContent = `${answeredCount} / ${total} answered`;
        return answeredCount;
    }

    // ----- Get selected answers -----
    function getSelectedAnswers() {
        const selected = {};
        const radios = document.querySelectorAll('input[type="radio"]:checked');
        radios.forEach(radio => {
            const name = radio.name;
            if (name && name.startsWith('question_')) {
                const qId = parseInt(name.split('_')[1], 10);
                selected[qId] = parseInt(radio.value, 10);
            }
        });
        return selected;
    }

    // ----- Compute result -----
    function computeResult(selectedMap) {
        let correctCount = 0;
        currentQuestions.forEach(q => {
            const userAnswer = selectedMap[q.id];
            if (userAnswer !== undefined && userAnswer === q.correct) {
                correctCount++;
            }
        });
        const total = currentQuestions.length;
        const score = correctCount / total;
        const passed = score >= PASS_THRESHOLD;
        return { correctCount, total, score, passed };
    }

    // ----- Display result -----
    function displayResult(result) {
        const { correctCount, total, score, passed } = result;
        const percent = Math.round(score * 100);

        resultBadge.textContent = passed ? '✅ PASS' : '❌ FAIL';
        resultBadge.className = `result-badge ${passed ? 'pass' : 'fail'}`;
        scoreDisplay.textContent = `${correctCount} / ${total}  (${percent}%)`;

        if (passed) {
            feedbackMessage.innerHTML = `<span class="emoji-big">🎉</span> Congratulations ${studentName}! You passed the exam.`;
        } else {
            feedbackMessage.innerHTML = `<span class="emoji-big">📚</span> Oops ${studentName}! You didn't reach the passing score.`;
        }

        reviewNote.textContent = passed 
            ? '✅ You can review your answers above.' 
            : '💡 Check your answers above and learn from mistakes.';

        resultPanel.classList.add('show');
        
        if (!examSubmitted) {
            saveResult(result);
            examSubmitted = true;
        }
    }

    // ----- Hide result -----
    function hideResult() {
        resultPanel.classList.remove('show');
    }

    // ----- Submit handler -----
    function handleSubmit() {
        const selected = getSelectedAnswers();
        const totalQuestions = currentQuestions.length;
        const answeredCount = Object.keys(selected).length;

        if (answeredCount < totalQuestions) {
            alert(`⚠️ You have answered ${answeredCount} out of ${totalQuestions} questions. Please answer all before submitting.`);
            return;
        }

        if (examSubmitted) {
            if (!confirm('You have already submitted this exam. Do you want to submit again?')) {
                return;
            }
        }

        const result = computeResult(selected);
        displayResult(result);
    }

    // ----- Reset handler -----
    function handleReset() {
        document.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.checked = false;
        });
        hideResult();
        updateAnsweredCounter();
        examSubmitted = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // ----- SECRET ADMIN ACCESS - Hidden from students -----
    function openAdminPanel() {
        const password = prompt('🔒 Enter admin password:');
        if (password === ADMIN_PASSWORD) {
            window.location.href = 'admin.html';
        } else if (password !== null) {
            alert('❌ Incorrect password. Access denied.');
        }
    }

    // Method 1: Secret keyboard shortcut (Ctrl+Shift+A)
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
            e.preventDefault();
            openAdminPanel();
        }
    });

    // Method 2: Double-click on footer
    const footerNote = document.querySelector('.footer-note');
    if (footerNote) {
        footerNote.addEventListener('dblclick', function(e) {
            e.preventDefault();
            openAdminPanel();
        });
    }

    // Method 3: Click on header 5 times quickly
    let headerClickCount = 0;
    let headerClickTimer = null;
    
    const headerElements = document.querySelectorAll('.exam-header h1, .student-card h2');
    headerElements.forEach(element => {
        element.addEventListener('click', function() {
            headerClickCount++;
            if (headerClickCount === 1) {
                headerClickTimer = setTimeout(() => {
                    headerClickCount = 0;
                }, 2000);
            } else if (headerClickCount === 5) {
                clearTimeout(headerClickTimer);
                headerClickCount = 0;
                openAdminPanel();
            }
        });
    });

    // Method 4: Type "admin" anywhere
    let typedSequence = '';
    document.addEventListener('keydown', function(e) {
        if (e.key.length === 1 && e.key.match(/[a-zA-Z]/)) {
            typedSequence += e.key.toLowerCase();
            if (typedSequence.length > 5) {
                typedSequence = typedSequence.slice(-5);
            }
            if (typedSequence === 'admin') {
                typedSequence = '';
                openAdminPanel();
            }
        }
    });

    // Console message for admins
    console.log('🔒 Admin access: Press Ctrl+Shift+A');

    // ----- Regular event listeners -----
    startExamBtn.addEventListener('click', startExam);

    studentNameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            studentIdInput.focus();
        }
    });

    studentIdInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            startExam();
        }
    });

    [studentNameInput, studentIdInput].forEach(input => {
        input.addEventListener('input', function() {
            if (studentNameInput.value.trim() && studentIdInput.value.trim()) {
                nameError.classList.add('hidden');
            }
        });
    });

    submitBtn.addEventListener('click', handleSubmit);
    resetBtn.addEventListener('click', handleReset);

    // Initialize
    hideResult();
})();