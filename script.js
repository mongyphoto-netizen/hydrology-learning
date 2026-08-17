// We assume vocabData (from data.js) is loaded before this script.
// It contains an array of 8 pages.

document.addEventListener('DOMContentLoaded', () => {
  if (typeof dashboardData === 'undefined') {
    console.error('dashboardData is not loaded. Make sure data.js is included.');
    return;
  }

  // --- 1. Login System ---
  const loginOverlay = document.getElementById('login-overlay');
  const loginForm = document.getElementById('login-form');
  const nameInput = document.getElementById('student-name');
  const codeInput = document.getElementById('student-code');

  // Check if already logged in
  const savedName = localStorage.getItem('studentName');
  const savedCode = localStorage.getItem('studentCode');
  
  if (savedName && savedCode) {
    loginOverlay.classList.remove('active');
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const code = codeInput.value.trim();
    if (name && code) {
      localStorage.setItem('studentName', name);
      localStorage.setItem('studentCode', code);
      loginOverlay.classList.remove('active');
    }
  });

  // --- 2. Dashboard Rendering & Navigation ---
  const topNav = document.getElementById('top-nav');
  const mainContent = document.getElementById('main-content');
  
  let firstPageId = dashboardData[0].id;
  let allVocabList = []; // For the quiz

  dashboardData.forEach((page, index) => {
    // ---- Nav Item ----
    const navItem = document.createElement('a');
    navItem.className = 'nav-item';
    navItem.dataset.target = page.id;
    navItem.innerText = page.title;
    topNav.appendChild(navItem);

    // ---- Main Page View ----
    const pageView = document.createElement('div');
    pageView.className = 'page-view';
    pageView.id = page.id;
    
    const pageHeader = document.createElement('div');
    pageHeader.className = 'page-header';
    pageHeader.innerHTML = `<h2>${page.title}</h2>`;
    pageView.appendChild(pageHeader);

    const contentGrid = document.createElement('div');
    contentGrid.className = 'content-grid';

    // Image Section
    const imageSection = document.createElement('div');
    imageSection.className = 'image-section';
    const imageContainer = document.createElement('div');
    imageContainer.className = 'image-container';
    const img = document.createElement('img');
    img.src = 'images/' + page.image;
    img.alt = page.title;
    imageContainer.appendChild(img);
    imageSection.appendChild(imageContainer);
    contentGrid.appendChild(imageSection);

    // Tables Section
    const tablesSection = document.createElement('div');
    tablesSection.className = 'tables-section';
    
    page.content.forEach(cat => {
      const tableContainer = document.createElement('div');
      tableContainer.className = 'category-table-container';
      const tableHeader = document.createElement('h3');
      tableHeader.innerText = cat.title;
      tableContainer.appendChild(tableHeader);
      
      const table = document.createElement('table');
      table.className = 'vocab-table';
      table.innerHTML = `
        <thead>
          <tr><th width="40%">คำศัพท์ (Term)</th><th width="60%">ความหมาย (Meaning)</th></tr>
        </thead>
        <tbody></tbody>
      `;
      const tbody = table.querySelector('tbody');
      
      cat.words.forEach(word => {
        allVocabList.push(word); // Collect all words for the quiz
        const tr = document.createElement('tr');
        tr.dataset.id = word.id;
        tr.innerHTML = `<td class="term-cell">${word.term}</td><td class="meaning-cell">${word.meaning}</td>`;
        tbody.appendChild(tr);
      });
      
      tableContainer.appendChild(table);
      tablesSection.appendChild(tableContainer);
    });

    contentGrid.appendChild(tablesSection);
    pageView.appendChild(contentGrid);
    mainContent.insertBefore(pageView, document.getElementById('page-quiz'));
  });

  // Add Quiz Nav Item manually
  const quizNavItem = document.createElement('a');
  quizNavItem.className = 'nav-item quiz-nav-btn';
  quizNavItem.dataset.target = 'page-quiz';
  quizNavItem.innerText = 'ทำแบบทดสอบ (Quiz)';
  topNav.appendChild(quizNavItem);

  const navItems = document.querySelectorAll('.nav-item');
  const pageViews = document.querySelectorAll('.page-view');

  function switchPage(targetId) {
    navItems.forEach(item => {
      if (item.dataset.target === targetId) item.classList.add('active');
      else item.classList.remove('active');
    });
    pageViews.forEach(view => {
      if (view.id === targetId) view.classList.add('active');
      else view.classList.remove('active');
    });
    mainContent.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      switchPage(item.dataset.target);
    });
  });

  // Init
  switchPage(firstPageId);


  // --- 3. Quiz Engine ---
  const btnStartQuiz = document.getElementById('btn-start-quiz');
  const btnRetryQuiz = document.getElementById('btn-retry-quiz');
  const quizIntro = document.getElementById('quiz-intro');
  const quizActive = document.getElementById('quiz-active');
  const quizResult = document.getElementById('quiz-result');
  
  const uiProgress = document.getElementById('quiz-progress');
  const uiScoreLive = document.getElementById('quiz-score-live');
  const uiQuestion = document.getElementById('quiz-question');
  const uiOptions = document.getElementById('quiz-options');

  let currentQuestionIndex = 0;
  let score = 0;
  let questions = [];
  let startTime = 0;
  let endTime = 0;

  // Helper: Shuffle array
  function shuffle(array) {
    let currentIndex = array.length, randomIndex;
    while (currentIndex != 0) {
      randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;
      [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
    return array;
  }

  function generateQuestions(total = 20) {
    let pool = shuffle([...allVocabList]);
    let selectedWords = pool.slice(0, total);
    
    return selectedWords.map(word => {
      // 50% chance for En->Th, 50% for Th->En
      const isEnToTh = Math.random() > 0.5;
      const questionText = isEnToTh ? word.term : word.meaning;
      const correctAnswer = isEnToTh ? word.meaning : word.term;
      
      // Pick 3 random wrong answers
      let distractors = [];
      while(distractors.length < 3) {
        let randomWord = allVocabList[Math.floor(Math.random() * allVocabList.length)];
        if(randomWord.id !== word.id) {
          let distractorOption = isEnToTh ? randomWord.meaning : randomWord.term;
          if(!distractors.includes(distractorOption)) {
            distractors.push(distractorOption);
          }
        }
      }
      
      let options = shuffle([correctAnswer, ...distractors]);
      
      return {
        question: questionText,
        options: options,
        answer: correctAnswer,
        isEnToTh: isEnToTh
      };
    });
  }

  function loadQuestion() {
    if (currentQuestionIndex >= questions.length) {
      showResult();
      return;
    }

    const q = questions[currentQuestionIndex];
    uiProgress.innerText = `ข้อ ${currentQuestionIndex + 1} / ${questions.length}`;
    uiScoreLive.innerText = `คะแนน: ${score}`;
    
    uiQuestion.innerText = q.question;
    if(q.isEnToTh) {
      uiQuestion.style.color = 'var(--primary)';
    } else {
      uiQuestion.style.color = 'var(--secondary)';
    }

    uiOptions.innerHTML = '';
    
    q.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'quiz-btn';
      btn.innerText = opt;
      btn.onclick = () => handleAnswer(btn, opt === q.answer);
      uiOptions.appendChild(btn);
    });
  }

  function handleAnswer(btn, isCorrect) {
    // Disable all buttons
    const allBtns = uiOptions.querySelectorAll('.quiz-btn');
    allBtns.forEach(b => b.disabled = true);

    if (isCorrect) {
      btn.classList.add('correct');
      score++;
    } else {
      btn.classList.add('wrong');
      // Highlight correct answer
      const q = questions[currentQuestionIndex];
      allBtns.forEach(b => {
        if(b.innerText === q.answer) b.classList.add('correct');
      });
    }
    
    uiScoreLive.innerText = `คะแนน: ${score}`;

    // Wait 1.5 seconds then load next
    setTimeout(() => {
      currentQuestionIndex++;
      loadQuestion();
    }, 1500);
  }

  function showResult() {
    quizActive.style.display = 'none';
    quizResult.style.display = 'block';
    
    // Calculate time
    endTime = Date.now();
    let timeDiff = Math.floor((endTime - startTime) / 1000); // in seconds
    let minutes = Math.floor(timeDiff / 60);
    let seconds = timeDiff % 60;
    let timeText = minutes > 0 ? `${minutes} นาที ${seconds} วินาที` : `${seconds} วินาที`;
    
    const studentName = localStorage.getItem('studentName') || 'Unknown';
    const studentCode = localStorage.getItem('studentCode') || 'Unknown';

    document.getElementById('result-name').innerText = studentName;
    document.getElementById('result-code').innerText = studentCode;
    document.getElementById('result-score').innerText = `${score} / ${questions.length}`;
    document.getElementById('result-time').innerText = timeText;

    // Send data to Google Sheets
    const loadingOverlay = document.getElementById('quiz-loading');
    const successMsg = document.getElementById('quiz-success-msg');
    
    loadingOverlay.classList.add('active');
    successMsg.style.display = 'none';

    const scriptURL = 'https://script.google.com/macros/s/AKfycbzlzK2-m6qM1AM7HSOVshcV0g_Jr1t4511ws6a4KtwWp_t62Bt1w6poia3vLf8-UoAg/exec';
    
    // Use URLSearchParams for x-www-form-urlencoded format that GAS e.parameter expects
    const formData = new URLSearchParams();
    formData.append('name', studentName);
    formData.append('code', studentCode);
    formData.append('score', score);
    formData.append('time', timeText);

    fetch(scriptURL, { method: 'POST', mode: 'no-cors', body: formData })
      .then(response => {
        loadingOverlay.classList.remove('active');
        successMsg.style.display = 'block';
      })
      .catch(error => {
        console.error('Error!', error.message);
        loadingOverlay.classList.remove('active');
        // Fallback success msg just in case
        successMsg.style.display = 'block';
      });
  }

  btnStartQuiz.addEventListener('click', () => {
    quizIntro.style.display = 'none';
    quizActive.style.display = 'block';
    quizResult.style.display = 'none';
    
    score = 0;
    currentQuestionIndex = 0;
    startTime = Date.now(); // Start timer
    questions = generateQuestions(20);
    loadQuestion();
  });

  btnRetryQuiz.addEventListener('click', () => {
    quizResult.style.display = 'none';
    quizIntro.style.display = 'block';
  });

});
